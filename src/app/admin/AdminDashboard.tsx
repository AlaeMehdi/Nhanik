"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { ChartCanvas, Loading } from "@/components/ui";
import { Kpi, usePolling, useTab, WorkspaceShell, type NavItem } from "@/components/Workspace";
import { useApi } from "@/lib/hooks";
import { api, type ProviderDTO } from "@/lib/client";
import { BookingsTab, CategoriesTab, CustomersTab, MessagesTab, SettingsTab } from "./AdminTabs";

type Overview = {
  kpis: {
    clients: number; newClients30: number; providersVerified: number; providersTotal: number; pendingCount: number;
    totalBookings: number; validBookings: number; todayBookings: number; gmv: number; commission: number; unreadMessages: number;
  };
  charts: { gmvMonthly: { labels: string[]; values: number[] }; byCategory: { labels: string[]; values: number[] } };
  pending: { id: string; name: string; city: string; typeLabel: string; rc: string; ice: string }[];
  activities: { id: string; actor: string; text: string; time: string }[];
};
type AdminProvider = ProviderDTO & { owner: { name: string; email: string | null; phone: string | null } | null; bookingsCount: number };

const NAV: NavItem[] = [
  { id: "overview", label: "Vue Plateforme", icon: "layout-grid", group: "Gouvernance" },
  { id: "verifications", label: "Vérifications Pro", icon: "shield-check", group: "Gouvernance" },
  { id: "customers", label: "Clients", icon: "users", group: "Gouvernance" },
  { id: "reservations", label: "Monitoring RDV", icon: "activity", group: "Gouvernance" },
  { id: "categories", label: "Catégories", icon: "layers", group: "Gouvernance" },
  { id: "messages", label: "Messages & Support", icon: "inbox", group: "Gouvernance" },
  { id: "settings", label: "Paramètres SaaS", icon: "sliders-horizontal", group: "Gouvernance" },
];

export function AdminDashboard() {
  const { user, toast, openLegal } = useApp();
  const router = useRouter();
  const [tab, setTab] = useTab("overview", NAV.map((n) => n.id));
  const overview = useApi<Overview>("/api/admin/overview");
  const providers = useApi<{ providers: AdminProvider[] }>(tab === "verifications" || tab === "overview" ? "/api/admin/providers" : null);
  usePolling(overview.reload, 30000);
  const [busy, setBusy] = useState(false);

  if (!user || user.role !== "ADMIN" || !overview.data) return <Loading />;
  const { kpis, charts } = overview.data;

  async function verify(id: string, action: "approve" | "revoke", name: string) {
    if (action === "revoke" && !confirm(`Retirer le badge Vérifié de ${name} ? Ses réservations seront suspendues.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/providers/${id}`, { method: "POST", body: { action } });
      toast(action === "approve" ? `✅ ${name} vérifié et activé sur le Marketplace.` : `⚠️ ${name} retiré des prestataires vérifiés.`);
      overview.reload();
      providers.reload();
    } catch (e) {
      toast(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  const inspect = (id: string) => {
    const p = providers.data?.providers.find((x) => x.id === id);
    if (p) openLegal(p);
  };

  const nav = NAV.map((n) =>
    n.id === "verifications" ? { ...n, badge: kpis.pendingCount } : n.id === "messages" ? { ...n, badge: kpis.unreadMessages } : n,
  );

  return (
    <WorkspaceShell
      org={{ kicker: "Console Administration", name: "NHANIK HQ · Maroc", meta: "Supervision réseau & conformité" }}
      orgStyle={{ box: { background: "var(--navy-900)", color: "#fff", borderColor: "var(--navy-800)" }, kicker: { color: "var(--gold-400)" }, name: { color: "#fff" }, meta: { color: "#94A3B8" } }}
      items={nav}
      tab={tab}
      onTab={setTab}
      footer={
        <button type="button" className="btn btn-secondary full-w btn-sm" onClick={() => router.push("/marketplace")}>
          <Icon name="external-link" /> Voir Marketplace public
        </button>
      }
      title={NAV.find((n) => n.id === tab)?.label ?? "Administration"}
      subtitle="Pilotage national des prestataires vérifiés, clients et réservations en temps réel."
      topRight={<span className="badge badge-gold">{kpis.todayBookings} RDV aujourd’hui</span>}
    >
      {tab === "overview" && (
        <>
          <div className="kpi-grid-4">
            <Kpi label="Clients inscrits" icon="users" value={kpis.clients} foot={<><span className="delta-up">+{kpis.newClients30}</span> sur 30 jours</>} />
            <Kpi label="Prestataires" icon="building-2" value={`${kpis.providersVerified} / ${kpis.providersTotal}`}
              foot={<><span className={kpis.pendingCount ? "delta-warn" : "delta-up"}>{kpis.pendingCount} en attente</span> d’audit RC/ICE</>} />
            <Kpi label="Total réservations" icon="calendar-check" value={kpis.totalBookings.toLocaleString("fr-FR")} foot={`${kpis.validBookings.toLocaleString("fr-FR")} actives/terminées`} />
            <Kpi label="GMV & Commission" icon="trending-up" value={`${kpis.gmv.toLocaleString("fr-FR")} DH`}
              foot={<>Revenu net est. : <strong className="tabular-nums">{kpis.commission.toLocaleString("fr-FR")} DH</strong></>} />
          </div>
          <div className="dash-split-2">
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Volume d’affaires plateforme</h3><p>GMV mensuel (DH) · 6 derniers mois</p></div></div>
              <ChartCanvas config={{
                type: "line",
                data: { labels: charts.gmvMonthly.labels, datasets: [{ label: "GMV (DH)", data: charts.gmvMonthly.values, borderColor: "#17283A", backgroundColor: "rgba(23, 40, 58, 0.08)", fill: true, tension: 0.35, borderWidth: 2.5, pointBackgroundColor: "#D7A934" }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
              }} />
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Répartition par métier</h3><p>Réservations actives et terminées</p></div></div>
              <ChartCanvas config={{
                type: "doughnut",
                data: { labels: charts.byCategory.labels, datasets: [{ data: charts.byCategory.values, backgroundColor: ["#17283A", "#D7A934", "#059669", "#64748B"], borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, cutout: "65%" },
              }} />
            </div>
          </div>
          <div className="dash-split-2">
            <div className="surface surface-pad">
              <div className="panel-head">
                <div><h3>Demandes de vérification prioritaires</h3><p>Approuvez un dossier pour activer son badge sur le Marketplace</p></div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab("verifications")}>Gérer la file ({kpis.pendingCount})</button>
              </div>
              {overview.data.pending.length === 0 ? (
                <p style={{ fontSize: 13.5, color: "var(--emerald-700)" }}>Tous les établissements inscrits sont actuellement vérifiés.</p>
              ) : (
                <div className="space-y-2">
                  {overview.data.pending.map((p) => (
                    <div key={p.id} className="detail-row-card">
                      <div>
                        <strong>{p.name}</strong> · {p.city} ({p.typeLabel})
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{p.rc} · ICE {p.ice}</div>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => inspect(p.id)} disabled={!providers.data}>Inspecter</button>
                        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => verify(p.id, "approve", p.name)}>Approuver</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="surface surface-pad">
              <div className="panel-head"><div><h3>Journal réseau</h3><p>Dernières actions clients, ateliers et administration</p></div></div>
              <div className="activity-list">
                {overview.data.activities.map((a) => (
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

      {tab === "verifications" && (
        <div className="surface surface-pad space-y-4">
          <div className="panel-head" style={{ marginBottom: 0 }}>
            <div><h3>Gestion des vérifications RC, ICE &amp; NARSA</h3><p>Validez les justificatifs légaux avant publication du badge Vérifié</p></div>
            <span className="badge badge-amber tabular-nums">{kpis.pendingCount} demande(s) en attente</span>
          </div>
          {!providers.data ? <Loading /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Établissement</th><th>Ville &amp; Métier</th><th>Gérant</th><th>RC &amp; ICE</th><th>Agrément</th><th>RDV</th><th>Statut</th><th>Décision</th></tr></thead>
                <tbody>
                  {providers.data.providers.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong><br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{p.address}</span></td>
                      <td>{p.city}<br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{p.typeLabel}</span></td>
                      <td style={{ fontSize: 12.5 }}>{p.owner?.name ?? "—"}<br /><span style={{ color: "var(--text-muted)" }}>{p.owner?.email ?? p.owner?.phone ?? ""}</span></td>
                      <td className="tabular-nums" style={{ fontSize: 12.5 }}>{p.legal.rc}<br />ICE: {p.legal.ice}</td>
                      <td style={{ fontSize: 12.5 }}>{p.legal.agrement}</td>
                      <td className="tabular-nums">{p.bookingsCount}</td>
                      <td>{p.verified ? <span className="badge badge-success">Vérifié</span> : <span className="badge badge-amber">En attente</span>}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openLegal(p)}>Dossier</button>
                          {p.verified ? (
                            <button type="button" className="btn btn-danger-ghost btn-sm" disabled={busy} onClick={() => verify(p.id, "revoke", p.name)}>Suspendre</button>
                          ) : (
                            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => verify(p.id, "approve", p.name)}>Valider</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "customers" && <CustomersTab />}
      {tab === "reservations" && <BookingsTab />}
      {tab === "categories" && <CategoriesTab />}
      {tab === "messages" && <MessagesTab onChange={overview.reload} />}
      {tab === "settings" && <SettingsTab />}
    </WorkspaceShell>
  );
}
