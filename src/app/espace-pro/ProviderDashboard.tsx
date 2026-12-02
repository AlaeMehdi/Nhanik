"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { ChartCanvas, Loading, NextStageButton, StageBadge } from "@/components/ui";
import { Kpi, usePolling, useTab, WorkspaceShell, type NavItem } from "@/components/Workspace";
import { useApi } from "@/lib/hooks";
import { api, exportCsv, todayLocalClient, type BookingDTO, type ProviderDTO, type Stage } from "@/lib/client";
import { CalendarTab, LegalTab, ServicesTab, SettingsTab } from "./ProTabs";

export type ProData = {
  today: string;
  provider: ProviderDTO;
  slotTemplates: { time: string; discount: number }[];
  kpis: { todayRev: number; todayDelta: number | null; totalRev: number; totalBookings: number; activeQueue: number; occupancy: number; openSlotsToday: number };
  charts: {
    revenue7d: { labels: string[]; values: number[] };
    statusCounts: { labels: string[]; values: number[] };
    monthly: { labels: string[]; values: number[] };
    peaks: { labels: string[]; offPeak: number[]; peak: number[] };
  };
  pkgStats: { name: string; count: number; revenue: number }[];
  customers: { name: string; phone: string; vehicle: string; visits: number; spent: number; lastDateLabel: string }[];
  reviews: { clientName: string; serviceName: string; score: number; comment: string }[];
  bookings: BookingDTO[];
  activities: { id: string; actor: string; text: string; time: string }[];
};

const NAV: NavItem[] = [
  { id: "overview", label: "Vue d’ensemble", icon: "layout-dashboard", group: "Opérations" },
  { id: "reservations", label: "Réservations", icon: "calendar-check", group: "Opérations" },
  { id: "customers", label: "Clients", icon: "users", group: "Opérations" },
  { id: "services", label: "Services & Tarifs", icon: "tag", group: "Opérations" },
  { id: "calendar", label: "Disponibilités", icon: "clock", group: "Opérations" },
  { id: "analytics", label: "Analytique & Revenus", icon: "bar-chart-3", group: "Pilotage & Conformité" },
  { id: "legal", label: "Profil Légal", icon: "shield-check", group: "Pilotage & Conformité" },
  { id: "settings", label: "Paramètres", icon: "settings", group: "Pilotage & Conformité" },
];
const QUEUE: Stage[] = ["confirmed", "checked_in", "in_progress", "ready"];

export function ProviderDashboard() {
  const { user, toast, openLegal } = useApp();
  const [tab, setTab] = useTab("overview", NAV.map((n) => n.id));
  const { data, reload, setData } = useApi<ProData>("/api/pro/dashboard");
  usePolling(reload);

  const [filter, setFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user || user.role !== "PROVIDER" || !data) return <Loading />;
  const { provider: p, kpis, charts } = data;
  const today = todayLocalClient();

  async function advance(id: string, stage: Stage) {
    setBusy(true);
    try {
      const res = await api<{ booking: BookingDTO }>(`/api/pro/bookings/${id}`, { method: "PATCH", body: { stage } });
      // Mise à jour immédiate de la ligne, puis rechargement des KPI
      setData((d) => (d ? { ...d, bookings: d.bookings.map((b) => (b.id === id ? res.booking : b)) } : d));
      toast(`Statut ${res.booking.ref} mis à jour et synchronisé côté Client.`);
      reload();
    } catch (e) {
      toast(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = data.bookings.filter((b) => {
    const okS = filter === "all" || (filter === "queue" ? ["confirmed", "checked_in", "in_progress"].includes(b.stage) : b.stage === filter);
    const okD = dateFilter === "all" || (dateFilter === "today" && b.date === today) || (dateFilter === "upcoming" && b.date > today) || (dateFilter === "history" && b.date < today);
    const okQ = !q || [b.ref, b.clientName, b.clientPhone, b.vehicleLabel, b.serviceName].some((v) => v.toLowerCase().includes(q));
    return okS && okD && okQ;
  });
  const upcoming = data.bookings
    .filter((b) => QUEUE.includes(b.stage) && b.date >= today)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 5);

  const nav = NAV.map((n) => (n.id === "reservations" ? { ...n, badge: kpis.activeQueue } : n));
  const title = NAV.find((n) => n.id === tab)?.label ?? "Console B2B";

  return (
    <WorkspaceShell
      org={{ kicker: "Espace Prestataire B2B", name: p.name, meta: `${p.city} · ${p.verified ? "Vérifié RC/ICE" : "Audit en cours"}` }}
      items={nav}
      tab={tab}
      onTab={setTab}
      footer={
        <button type="button" className="btn btn-secondary full-w btn-sm" onClick={() => openLegal(p)}>
          <Icon name="file-badge" /> Fiche Légale Publique
        </button>
      }
      title={title}
      subtitle={`${p.name} · ${p.address} · Capacité ${p.capacity} poste(s)`}
      topRight={
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className={`badge ${p.verified ? "badge-success" : "badge-amber"}`}>{p.verified ? "Badge Vérifié Actif" : "Vérification en attente"}</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setFilter("queue"); setDateFilter("all"); setTab("reservations"); }}>
            <Icon name="list-checks" /> File active ({kpis.activeQueue})
          </button>
        </div>
      }
    >
      {!p.verified && tab === "overview" && (
        <div className="cert-box" style={{ fontSize: 13 }}>
          <strong>Dossier en cours de vérification.</strong> Votre établissement est visible sur le Marketplace avec la mention « Audit en cours ». Les réservations s’ouvriront dès la validation de vos documents RC / ICE par l’équipe NHANIK.
        </div>
      )}

      {tab === "overview" && (
        <>
          <div className="kpi-grid-4">
            <Kpi label="Revenus du jour" icon="banknote" value={`${kpis.todayRev} DH`}
              foot={<>{kpis.todayDelta != null && <span className={kpis.todayDelta >= 0 ? "delta-up" : "delta-warn"}>{kpis.todayDelta >= 0 ? "+" : ""}{kpis.todayDelta} %</span>} vs moy. 7 j (total {kpis.totalRev.toLocaleString("fr-FR")} DH)</>} />
            <Kpi label="Total réservations" icon="calendar-check" value={kpis.totalBookings} foot={`${kpis.activeQueue} dossier(s) en file active`} />
            <Kpi label="Taux d’occupation" icon="gauge" value={`${kpis.occupancy} %`} foot={`${kpis.openSlotsToday} créneau(x) libre(s) aujourd’hui`} />
            <Kpi label="Note moyenne" icon="star" value={`${p.rating} / 5`} foot={`${p.reviewsCount} avis vérifiés H+2`} />
          </div>
          <div className="dash-split-2">
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Tendance des revenus (7 derniers jours)</h3><p>Chiffre d’affaires journalier en Dirhams (DH)</p></div></div>
              <ChartCanvas config={{
                type: "line",
                data: { labels: charts.revenue7d.labels, datasets: [{ label: "Revenus (DH)", data: charts.revenue7d.values, borderColor: "#17283A", backgroundColor: "rgba(215, 169, 52, 0.18)", fill: true, tension: 0.35, borderWidth: 2.5, pointBackgroundColor: "#D7A934" }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
              }} />
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Répartition des réservations</h3><p>Par statut · 30 derniers jours</p></div></div>
              <ChartCanvas config={{
                type: "doughnut",
                data: { labels: charts.statusCounts.labels, datasets: [{ data: charts.statusCounts.values, backgroundColor: ["#17283A", "#D7A934", "#059669", "#94A3B8", "#FCA5A5"], borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, cutout: "65%" },
              }} />
            </div>
          </div>
          <div className="dash-split-2">
            <div className="surface surface-pad">
              <div className="panel-head">
                <div><h3>Prochaines réservations</h3><p>Faites avancer le statut pour notifier le client en direct</p></div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab("reservations")}>Tout voir</button>
              </div>
              <div className="space-y-2">
                {upcoming.length === 0 && <p className="empty-state">Aucun dossier en attente.</p>}
                {upcoming.map((b) => (
                  <div key={b.id} className="detail-row-card">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{b.ref} · {b.clientName} <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>({b.dateLabel} {b.time})</span></div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{b.serviceName} · {b.vehicleLabel}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <StageBadge stage={b.stage} />
                      <NextStageButton b={b} onAdvance={advance} busy={busy} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Activité récente</h3><p>Journal temps réel atelier &amp; clients</p></div></div>
              <div className="activity-list">
                {data.activities.length === 0 && <p className="empty-state">Aucune activité.</p>}
                {data.activities.map((a) => (
                  <div key={a.id} className="activity-item">
                    <span className="activity-dot" />
                    <div>
                      <div style={{ color: "var(--text-primary)" }}><strong>{a.actor}</strong> — {a.text}</div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>{a.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "reservations" && (
        <div className="surface surface-pad space-y-4">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div className="chip-group">
              {[["all", `Tous (${data.bookings.length})`], ["queue", "File active"], ["ready", "Prêts"], ["completed", "Terminés"], ["cancelled", "Annulés"]].map(([k, l]) => (
                <button key={k} type="button" className={`chip ${filter === k ? "active" : ""}`} onClick={() => setFilter(k)}>{l}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select className="select-input" style={{ width: "auto" }} value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
                <option value="all">Toutes dates (60 j)</option>
                <option value="today">Aujourd’hui</option>
                <option value="upcoming">À venir</option>
                <option value="history">Historique</option>
              </select>
              <div className="input-icon-wrap">
                <Icon name="search" />
                <input type="search" className="input-field" placeholder="Client, plaque, réf..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                exportCsv("nhanik-reservations-b2b.csv", ["Ref", "Date", "Heure", "Client", "Telephone", "Vehicule", "Service", "Tarif (DH)", "Statut"],
                  filtered.map((b) => [b.ref, b.date, b.time, b.clientName, b.clientPhone, b.vehicleLabel, b.serviceName, b.price, b.stage]));
                toast("Export CSV téléchargé.");
              }}>
                <Icon name="download" /> CSV
              </button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Réf.</th><th>Heure / Date</th><th>Client</th><th>Véhicule</th><th>Prestation</th><th>Montant</th><th>Statut</th><th>Action</th></tr></thead>
              <tbody>
                {filtered.length === 0 && <tr><td colSpan={8} className="empty-state">Aucune réservation trouvée.</td></tr>}
                {filtered.slice(0, 200).map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.ref}</strong></td>
                    <td className="tabular-nums"><strong>{b.time}</strong><br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{b.dateLabel}</span></td>
                    <td><strong>{b.clientName}</strong><br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{b.clientPhone}</span></td>
                    <td>{b.vehicleLabel}</td>
                    <td>{b.serviceName}<br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{b.duration} min</span></td>
                    <td className="tabular-nums"><strong>{b.price} DH</strong></td>
                    <td><StageBadge stage={b.stage} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <NextStageButton b={b} onAdvance={advance} busy={busy} />
                        {b.stage !== "cancelled" && (
                          <select className="select-input" style={{ width: "auto", padding: "5px 8px", fontSize: 12 }} value={b.stage} disabled={busy}
                            onChange={(e) => advance(b.id, e.target.value as Stage)}>
                            <option value="confirmed">Confirmé</option>
                            <option value="checked_in">Arrivé</option>
                            <option value="in_progress">En cours</option>
                            <option value="ready">Prêt</option>
                            <option value="completed">Terminé</option>
                            <option value="cancelled">Annulé</option>
                          </select>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length > 200 && <p className="form-hint">200 premières lignes affichées — affinez les filtres ou exportez en CSV.</p>}
        </div>
      )}

      {tab === "customers" && (
        <div className="surface surface-pad space-y-4">
          <div className="panel-head" style={{ marginBottom: 0 }}>
            <div><h3>Répertoire Clients ({data.customers.length})</h3><p>Conducteurs ayant réservé dans votre établissement</p></div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Client</th><th>Téléphone</th><th>Véhicule</th><th>Visites</th><th>CA généré</th><th>Dernier passage</th></tr></thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.phone}>
                    <td><strong>{c.name}</strong></td>
                    <td className="tabular-nums">{c.phone}</td>
                    <td>{c.vehicle}</td>
                    <td className="tabular-nums"><span className="badge badge-navy">{c.visits}</span></td>
                    <td className="tabular-nums"><strong>{c.spent.toLocaleString("fr-FR")} DH</strong></td>
                    <td>{c.lastDateLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "services" && <ServicesTab provider={p} onChange={reload} />}
      {tab === "calendar" && <CalendarTab provider={p} templates={data.slotTemplates} onChange={reload} />}

      {tab === "analytics" && (
        <div className="space-y-4">
          <div className="dash-equal-2">
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Revenus mensuels</h3><p>Progression sur 6 mois (DH)</p></div></div>
              <ChartCanvas config={{
                type: "bar",
                data: { labels: charts.monthly.labels, datasets: [{ label: "Revenus mensuels (DH)", data: charts.monthly.values, backgroundColor: "#17283A", borderRadius: 6 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
              }} />
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Heures de pointe vs Heures creuses</h3><p>Répartition horaire des réservations</p></div></div>
              <ChartCanvas config={{
                type: "bar",
                data: {
                  labels: charts.peaks.labels,
                  datasets: [
                    { label: "Heures creuses (remisées)", data: charts.peaks.offPeak, backgroundColor: "#D7A934", borderRadius: 4 },
                    { label: "Heures pleines", data: charts.peaks.peak, backgroundColor: "#17283A", borderRadius: 4 },
                  ],
                },
                options: { responsive: true, maintainAspectRatio: false },
              }} />
            </div>
          </div>
          <div className="dash-equal-2">
            <div className="surface surface-pad">
              <div className="panel-head"><h3>Performance par forfait</h3></div>
              <div className="space-y-3">
                {data.pkgStats.map((s) => {
                  const max = Math.max(1, ...data.pkgStats.map((x) => x.revenue));
                  return (
                    <div key={s.name}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                        <span>{s.name} ({s.count})</span>
                        <strong className="tabular-nums">{s.revenue.toLocaleString("fr-FR")} DH</strong>
                      </div>
                      <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.round((s.revenue / max) * 100)}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><h3>Avis clients vérifiés ({p.reviewsCount})</h3></div>
              {data.reviews.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Aucun avis détaillé pour le moment.</p>
              ) : (
                <div className="space-y-2">
                  {data.reviews.map((r, i) => (
                    <div key={i} className="detail-row-card">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{r.clientName} · {r.serviceName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>« {r.comment} »</div>
                      </div>
                      <span className="badge badge-success tabular-nums">{r.score}/10</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "legal" && <LegalTab provider={p} onChange={reload} />}
      {tab === "settings" && <SettingsTab provider={p} onChange={reload} />}
    </WorkspaceShell>
  );
}
