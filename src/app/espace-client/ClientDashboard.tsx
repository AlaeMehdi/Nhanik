"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { Loading, StageBadge, StageStepper } from "@/components/ui";
import { Kpi, usePolling, useTab, WorkspaceShell } from "@/components/Workspace";
import { useApi } from "@/lib/hooks";
import { api, exportCsv, type BookingDTO } from "@/lib/client";

const TABS = ["treatments", "invoices", "profile"];
const ACTIVE = (s: string) => !["completed", "cancelled"].includes(s);

export function ClientDashboard() {
  const { user, refreshUser, toast } = useApp();
  const router = useRouter();
  const [tab, setTab] = useTab("treatments", TABS);
  const { data, reload } = useApi<{ bookings: BookingDTO[] }>("/api/me/bookings");
  usePolling(reload);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user || user.role !== "CLIENT") return <Loading />;
  if (!data) return <Loading />;

  const all = data.bookings;
  const activeCount = all.filter((b) => ACTIVE(b.stage)).length;
  const completed = all.filter((b) => b.stage === "completed");
  const spent = all.filter((b) => b.stage !== "cancelled").reduce((s, b) => s + b.price, 0);
  const rated = all.filter((b) => b.feedback);
  const avgScore = rated.length ? (rated.reduce((s, b) => s + b.feedback!.score, 0) / rated.length).toFixed(1) : null;

  const q = search.trim().toLowerCase();
  const list = all.filter((b) => {
    const okF =
      filter === "all" ||
      (filter === "active" && ACTIVE(b.stage)) ||
      (filter === "completed" && b.stage === "completed") ||
      (filter === "cancelled" && b.stage === "cancelled");
    const okQ = !q || [b.ref, b.providerName, b.serviceName, b.vehicleLabel].some((v) => v.toLowerCase().includes(q));
    return okF && okQ;
  });
  // Rendez-vous actifs en premier (prochain d'abord), puis historique
  list.sort((a, b) => {
    const aa = ACTIVE(a.stage), bb = ACTIVE(b.stage);
    if (aa !== bb) return aa ? -1 : 1;
    const ka = `${a.date} ${a.time}`, kb = `${b.date} ${b.time}`;
    return aa ? ka.localeCompare(kb) : kb.localeCompare(ka);
  });

  async function act(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    try {
      await fn();
      toast(msg);
      reload();
    } catch (e) {
      toast(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  function submitReview(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const score = Number(f.get("score"));
    act(
      () => api(`/api/bookings/${id}/review`, { method: "POST", body: { score, comment: String(f.get("comment") || "") } }),
      `Merci ! Avis vérifié (${score}/10) enregistré.`,
    ).then(() => setRating(null));
  }

  const primary = user.vehicles.find((v) => v.isPrimary) ?? user.vehicles[0];

  return (
    <WorkspaceShell
      org={{ kicker: "Espace Conducteur", name: user.name, meta: `${user.city || "—"} · ${user.vehicles.length} véhicule(s)` }}
      items={[
        { id: "treatments", label: "Traitements & Suivi", icon: "activity", badge: activeCount, group: "Mon véhicule & RDV" },
        { id: "invoices", label: "Factures & Dépenses", icon: "receipt", group: "Mon véhicule & RDV" },
        { id: "profile", label: "Profil & Véhicules", icon: "car", group: "Mon véhicule & RDV" },
      ]}
      tab={tab}
      onTab={setTab}
      footer={
        <button type="button" className="btn btn-gold full-w btn-sm" onClick={() => router.push("/reserver")}>
          <Icon name="plus" /> Nouvelle réservation
        </button>
      }
      title={`Bonjour ${user.name.split(" ")[0]}`}
      subtitle="Suivez vos interventions en temps réel, vos dépenses et vos véhicules enregistrés."
      topRight={<span className="badge badge-navy"><span className="live-dot" /> Suivi atelier en direct</span>}
    >
      <div className="kpi-grid-4">
        <Kpi label="En cours" icon="activity" value={activeCount} foot="Suivi atelier en direct" />
        <Kpi label="Prestations terminées" icon="check-circle-2" value={`${completed.length} / ${all.length}`} foot={avgScore ? <>Note moyenne donnée : <strong>{avgScore}/10</strong></> : "Aucun avis publié"} />
        <Kpi label="Budget cumulé" icon="wallet" value={`${spent} DH`} foot="Paiements sur place" />
        <Kpi label="Véhicules" icon="car" value={user.vehicles.length} foot={primary?.brand ?? "—"} />
      </div>

      {tab === "treatments" && (
        <div className="surface surface-pad space-y-4">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div className="chip-group">
              {[
                ["all", `Tous (${all.length})`],
                ["active", `En cours (${activeCount})`],
                ["completed", `Terminés (${completed.length})`],
                ["cancelled", "Annulés"],
              ].map(([k, l]) => (
                <button key={k} type="button" className={`chip ${filter === k ? "active" : ""}`} onClick={() => setFilter(k)}>{l}</button>
              ))}
            </div>
            <div className="input-icon-wrap" style={{ minWidth: 250 }}>
              <Icon name="search" />
              <input type="search" className="input-field" placeholder="Réf., centre, service..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          <div className="space-y-3">
            {list.length === 0 && <div className="empty-state">Aucune prestation ne correspond à votre recherche.</div>}
            {list.map((b) => (
              <div key={b.id} className={`treatment-card ${ACTIVE(b.stage) ? "active-live" : ""}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "var(--navy-900)" }}>{b.ref} · {b.serviceName}</div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
                      {b.providerName} · {b.dateLabel} à <strong className="tabular-nums">{b.time}</strong> · {b.vehicleLabel}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <strong className="tabular-nums" style={{ fontSize: 15, color: "var(--navy-900)" }}>{b.price} DH</strong>
                    <StageBadge stage={b.stage} />
                  </div>
                </div>
                {b.stage !== "cancelled" && <StageStepper stage={b.stage} />}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, fontSize: 13, color: "var(--text-secondary)" }}>
                  <span>Note atelier : <em>{b.note}</em></span>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {b.stage === "confirmed" && (
                      <button type="button" className="btn btn-danger-ghost btn-sm" disabled={busy}
                        onClick={() => confirm(`Annuler le rendez-vous ${b.ref} ?`) && act(() => api(`/api/bookings/${b.id}/cancel`, { method: "POST" }), "RDV annulé et créneau libéré.")}>
                        Annuler RDV
                      </button>
                    )}
                    {(b.stage === "completed" || b.stage === "cancelled") && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => router.push(`/reserver?provider=${b.providerId}`)}>Re-réserver</button>
                    )}
                    {(b.stage === "ready" || b.stage === "completed") && !b.feedback && (
                      <button type="button" className="btn btn-gold btn-sm" onClick={() => setRating(b.id)}>Évaluer (H+2)</button>
                    )}
                    {b.feedback && <span className="badge badge-success tabular-nums">Avis vérifié : {b.feedback.score}/10</span>}
                  </div>
                </div>
                {rating === b.id && (
                  <form className="surface surface-pad-sm form-stack" style={{ borderColor: "var(--gold-500)", background: "var(--gold-50)" }} onSubmit={(e) => submitReview(e, b.id)}>
                    <div className="form-row-2">
                      <div>
                        <label className="field-label">Note globale (1 à 10)</label>
                        <select name="score" className="select-input" defaultValue="9">
                          <option value="10">10 / 10 — Excellent</option>
                          <option value="9">9 / 10 — Très satisfait</option>
                          <option value="8">8 / 10 — Satisfait</option>
                          <option value="7">7 / 10 — Correct</option>
                          <option value="5">5 / 10 — Moyen</option>
                          <option value="3">3 / 10 — Décevant</option>
                        </select>
                      </div>
                      <div>
                        <label className="field-label">Commentaire vérifié</label>
                        <input name="comment" className="input-field" maxLength={500} defaultValue="Créneau et tarif annoncés respectés." />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRating(null)}>Annuler</button>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Publier mon avis</button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "invoices" && (
        <div className="surface surface-pad space-y-4">
          <div className="panel-head" style={{ marginBottom: 0 }}>
            <div><h3>Factures &amp; Dépenses</h3><p>Historique de vos réservations confirmées et terminées</p></div>
            <button type="button" className="btn btn-secondary btn-sm"
              onClick={() => {
                exportCsv("nhanik-depenses-client.csv", ["Reference", "Date", "Heure", "Prestataire", "Service", "Montant (DH)", "Statut"],
                  all.filter((b) => b.stage !== "cancelled").map((b) => [b.ref, b.date, b.time, b.providerName, b.serviceName, b.price, b.stage]));
                toast("Export CSV téléchargé.");
              }}>
              <Icon name="download" /> Exporter CSV
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Référence</th><th>Date</th><th>Prestataire</th><th>Service</th><th>Montant</th><th>Statut</th></tr></thead>
              <tbody>
                {all.filter((b) => b.stage !== "cancelled").map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.ref}</strong></td>
                    <td className="tabular-nums">{b.dateLabel} · {b.time}</td>
                    <td>{b.providerName}</td>
                    <td>{b.serviceName}</td>
                    <td className="tabular-nums"><strong>{b.price} DH</strong>{b.discount > 0 && <span style={{ fontSize: 11.5, color: "var(--emerald-700)" }}> (-{b.discount}%)</span>}</td>
                    <td>{b.stage === "completed" ? <span className="badge badge-success">Réglé sur place</span> : <span className="badge badge-amber">À régler sur place</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "profile" && <ClientProfile onSaved={refreshUser} />}
    </WorkspaceShell>
  );
}

function ClientProfile({ onSaved }: { onSaved: () => Promise<unknown> }) {
  const { user, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;
  const primary = user.vehicles.find((v) => v.isPrimary) ?? user.vehicles[0];

  async function run(fn: () => Promise<unknown>, msg: string, form?: HTMLFormElement) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onSaved();
      toast(msg);
      form?.reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    run(
      () => api("/api/me/profile", {
        method: "PATCH",
        body: {
          name: f.name, phone: f.phone, email: f.email, city: f.city,
          primaryVehicle: { brand: f.brand, plate: f.plate, km: f.km },
          ...(f.newPassword ? { currentPassword: f.currentPassword, newPassword: f.newPassword } : {}),
        },
      }),
      "Profil client et véhicule mis à jour.",
    );
  }

  function addVehicle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = Object.fromEntries(new FormData(formEl)) as Record<string, string>;
    run(() => api("/api/me/vehicles", { method: "POST", body: f }), "Nouveau véhicule ajouté.", formEl);
  }

  return (
    <div className="dash-equal-2">
      <form className="surface surface-pad form-stack" onSubmit={saveProfile} key={user.id + (primary?.id ?? "")}>
        <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Informations personnelles</h3>
        <div className="form-row-2">
          <div><label className="field-label">Nom complet</label><input name="name" className="input-field" defaultValue={user.name} required /></div>
          <div><label className="field-label">Téléphone WhatsApp</label><input name="phone" className="input-field" defaultValue={user.phone ?? ""} required /></div>
        </div>
        <div className="form-row-2">
          <div><label className="field-label">Email</label><input name="email" type="email" className="input-field" defaultValue={user.email ?? ""} /></div>
          <div><label className="field-label">Ville</label><input name="city" className="input-field" defaultValue={user.city ?? ""} /></div>
        </div>
        <div className="form-row-3">
          <div><label className="field-label">Véhicule principal</label><input name="brand" className="input-field" defaultValue={primary?.brand ?? ""} required /></div>
          <div><label className="field-label">Immatriculation</label><input name="plate" className="input-field" defaultValue={primary?.plate ?? ""} /></div>
          <div><label className="field-label">Kilométrage</label><input name="km" className="input-field" defaultValue={primary?.km ?? ""} /></div>
        </div>
        <div className="form-row-2" style={{ paddingTop: 8, borderTop: "1px solid var(--border-hairline)" }}>
          <div><label className="field-label">Mot de passe actuel</label><input name="currentPassword" type="password" className="input-field" autoComplete="current-password" /></div>
          <div><label className="field-label">Nouveau mot de passe</label><input name="newPassword" type="password" minLength={8} className="input-field" autoComplete="new-password" placeholder="Laisser vide pour ne pas changer" /></div>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>Enregistrer mon profil</button>
      </form>

      <div className="surface surface-pad space-y-4">
        <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Mes véhicules ({user.vehicles.length})</h3>
        <div className="space-y-2">
          {user.vehicles.map((v) => (
            <div key={v.id} className="detail-row-card">
              <div>
                <strong style={{ fontSize: 14 }}>{v.brand}</strong>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Immatriculation : {v.plate} · Kilométrage : {v.km || "N/A"}</div>
              </div>
              {v.isPrimary ? (
                <span className="badge badge-navy">Principal</span>
              ) : (
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => api(`/api/me/vehicles/${v.id}`, { method: "PATCH" }), "Véhicule principal mis à jour.")}>Principal</button>
                  <button type="button" className="btn btn-danger-ghost btn-sm" disabled={busy} onClick={() => run(() => api(`/api/me/vehicles/${v.id}`, { method: "DELETE" }), "Véhicule supprimé.")}>Supprimer</button>
                </div>
              )}
            </div>
          ))}
        </div>
        <form className="form-stack" style={{ paddingTop: 12, borderTop: "1px solid var(--border-hairline)" }} onSubmit={addVehicle}>
          <div style={{ fontWeight: 600, fontSize: 13.5 }}>Ajouter un véhicule</div>
          <div className="form-row-3">
            <input name="brand" className="input-field" placeholder="Modèle (ex : Renault Clio 5)" required />
            <input name="plate" className="input-field" placeholder="Immatriculation" required />
            <input name="km" className="input-field" placeholder="Kilométrage" />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} disabled={busy}>Ajouter ce véhicule</button>
        </form>
      </div>
    </div>
  );
}
