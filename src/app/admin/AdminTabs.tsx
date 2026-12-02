"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { Loading, StageBadge } from "@/components/ui";
import { Toggle } from "@/components/Workspace";
import { useApi } from "@/lib/hooks";
import { api, exportCsv, type BookingDTO } from "@/lib/client";

function useAdminAction(onChange: () => void) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    try {
      await fn();
      toast(msg);
      onChange();
    } catch (e) {
      toast(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

/* ---------------------------------------------------------------- Clients */

type Customer = { id: string; name: string; phone: string; email: string | null; city: string; vehicle: string; bookings: number; status: "ACTIVE" | "SUSPENDED"; joinedAt: string };

export function CustomersTab() {
  const { data, reload } = useApi<{ customers: Customer[] }>("/api/admin/customers");
  const { busy, run } = useAdminAction(reload);
  const [q, setQ] = useState("");
  if (!data) return <Loading />;
  const s = q.trim().toLowerCase();
  const list = data.customers.filter((c) => !s || [c.name, c.phone, c.city, c.vehicle, c.email ?? ""].some((v) => v.toLowerCase().includes(s)));
  return (
    <div className="surface surface-pad space-y-4">
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div><h3>Gestion des clients ({data.customers.length})</h3><p>Comptes automobilistes enregistrés sur la plateforme</p></div>
        <div className="input-icon-wrap" style={{ minWidth: 240 }}>
          <Icon name="search" />
          <input type="search" className="input-field" placeholder="Nom, téléphone, ville..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Client</th><th>Téléphone</th><th>Ville</th><th>Véhicule principal</th><th>Réservations</th><th>Statut</th><th>Action</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Inscrit le {c.joinedAt}</span></td>
                <td className="tabular-nums">{c.phone}</td>
                <td>{c.city}</td>
                <td>{c.vehicle}</td>
                <td className="tabular-nums"><strong>{c.bookings}</strong></td>
                <td>{c.status === "ACTIVE" ? <span className="badge badge-success">Actif</span> : <span className="badge badge-danger">Suspendu</span>}</td>
                <td>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
                    onClick={() => run(
                      () => api(`/api/admin/customers/${c.id}`, { method: "PATCH", body: { status: c.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" } }),
                      `Compte ${c.name} : ${c.status === "ACTIVE" ? "Suspendu" : "Actif"}.`,
                    )}>
                    {c.status === "ACTIVE" ? "Suspendre" : "Réactiver"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Monitoring RDV */

export function BookingsTab() {
  const { toast } = useApp();
  const [city, setCity] = useState("all");
  const [stage, setStage] = useState("all");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  const meta = useApi<{ providerCities: string[] }>("/api/meta");
  const url = `/api/admin/bookings?city=${encodeURIComponent(city)}&stage=${stage}&q=${encodeURIComponent(debounced)}`;
  const { data, loading } = useApi<{ total: number; bookings: BookingDTO[] }>(url);

  return (
    <div className="surface surface-pad space-y-4">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select className="select-input" style={{ width: "auto" }} value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">Toutes les villes</option>
            {(meta.data?.providerCities ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="select-input" style={{ width: "auto" }} value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="all">Tous statuts</option>
            <option value="confirmed">Confirmé</option>
            <option value="checked_in">Véhicule arrivé</option>
            <option value="in_progress">En cours</option>
            <option value="ready">Prêt</option>
            <option value="completed">Terminé</option>
            <option value="cancelled">Annulé</option>
          </select>
          {data && <span className="badge badge-navy tabular-nums" style={{ alignSelf: "center" }}>{data.total.toLocaleString("fr-FR")} résultat(s)</span>}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="search" className="input-field" style={{ minWidth: 220 }} placeholder="Réf. (NH-123), client, centre..." value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="btn btn-secondary btn-sm" disabled={!data}
            onClick={() => {
              exportCsv("nhanik-monitoring-admin.csv", ["Ref", "Prestataire", "Ville", "Client", "Service", "Date", "Heure", "Tarif (DH)", "Statut"],
                (data?.bookings ?? []).map((b) => [b.ref, b.providerName, b.providerCity, b.clientName, b.serviceName, b.date, b.time, b.price, b.stage]));
              toast("Export monitoring téléchargé.");
            }}>
            <Icon name="download" /> CSV
          </button>
        </div>
      </div>
      {loading && !data ? <Loading /> : (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Réf.</th><th>Prestataire</th><th>Client</th><th>Service</th><th>Créneau</th><th>Montant</th><th>Statut</th></tr></thead>
            <tbody>
              {data?.bookings.length === 0 && <tr><td colSpan={7} className="empty-state">Aucune réservation.</td></tr>}
              {data?.bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.ref}</strong></td>
                  <td>{b.providerName}<br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{b.providerCity}</span></td>
                  <td>{b.clientName}<br /><span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{b.vehicleLabel}</span></td>
                  <td>{b.serviceName}</td>
                  <td className="tabular-nums">{b.dateLabel} · {b.time}</td>
                  <td className="tabular-nums"><strong>{b.price} DH</strong></td>
                  <td><StageBadge stage={b.stage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.total > data.bookings.length && <p className="form-hint">{data.bookings.length} plus récentes affichées sur {data.total.toLocaleString("fr-FR")} — affinez les filtres.</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- Catégories */

type Category = { id: string; name: string; demandShare: string; phase: string; avgDuration: number; commissionPct: number; regulatedPrice: boolean; active: boolean; providersCount: number };

export function CategoriesTab() {
  const { data, reload } = useApi<{ categories: Category[] }>("/api/admin/categories");
  const { busy, run } = useAdminAction(reload);
  if (!data) return <Loading />;
  return (
    <div className="surface surface-pad space-y-4">
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div><h3>Catégories de services automobiles</h3><p>Commissions B2B et règles tarifaires par métier · une catégorie en pause disparaît du Marketplace</p></div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Catégorie</th><th>Part demande (Étude)</th><th>Phase</th><th>Prestataires</th><th>Durée moy.</th><th>Commission (%)</th><th>Statut</th><th>Action</th></tr></thead>
          <tbody>
            {data.categories.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong>{c.regulatedPrice && <><br /><span className="badge badge-navy" style={{ marginTop: 4 }}>Tarif réglementé NARSA</span></>}</td>
                <td className="tabular-nums">{c.demandShare}</td>
                <td>{c.phase}</td>
                <td className="tabular-nums">{c.providersCount}</td>
                <td className="tabular-nums">{c.avgDuration} min</td>
                <td>
                  <input type="number" min={0} max={30} className="input-field tabular-nums" style={{ width: 76, padding: "5px 8px" }} defaultValue={c.commissionPct}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v !== c.commissionPct) run(() => api(`/api/admin/categories/${c.id}`, { method: "PATCH", body: { commissionPct: v } }), `Commission ${c.name} mise à jour (${v} %).`);
                    }} />
                </td>
                <td>{c.active ? <span className="badge badge-success">Active</span> : <span className="badge badge-neutral">En pause</span>}</td>
                <td>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
                    onClick={() => run(() => api(`/api/admin/categories/${c.id}`, { method: "PATCH", body: { active: !c.active } }), `${c.name} ${c.active ? "mise en pause" : "activée"}.`)}>
                    {c.active ? "Mettre en pause" : "Activer"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Messages */

type Message = { id: string; name: string; phone: string; email: string | null; subject: string; message: string; handled: boolean; createdAt: string };
const SUBJECTS: Record<string, string> = {
  partenariat: "Partenariat station / garage",
  support: "Aide réservation",
  reclamation: "Réclamation créneau / prix",
  academique: "Partenariat / Évaluation",
};

export function MessagesTab({ onChange }: { onChange: () => void }) {
  const { data, reload } = useApi<{ messages: Message[] }>("/api/admin/messages");
  const { busy, run } = useAdminAction(() => {
    reload();
    onChange();
  });
  if (!data) return <Loading />;
  return (
    <div className="surface surface-pad space-y-4">
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div><h3>Messages reçus ({data.messages.length})</h3><p>Formulaire de contact · objectif de traitement sous 2h</p></div>
      </div>
      {data.messages.length === 0 && <p className="empty-state">Aucun message.</p>}
      <div className="space-y-3">
        {data.messages.map((m) => (
          <div key={m.id} className={`msg-card ${m.handled ? "handled" : ""}`}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div>
                <strong>{m.name}</strong> · <span className="tabular-nums">{m.phone}</span>{m.email ? ` · ${m.email}` : ""}
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{SUBJECTS[m.subject] ?? m.subject} · {m.createdAt}</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {m.handled ? <span className="badge badge-success">Traité</span> : <span className="badge badge-amber">À traiter</span>}
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
                  onClick={() => run(() => api(`/api/admin/messages/${m.id}`, { method: "PATCH", body: { handled: !m.handled } }), m.handled ? "Message rouvert." : "Message marqué comme traité.")}>
                  {m.handled ? "Rouvrir" : "Marquer traité"}
                </button>
              </div>
            </div>
            <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginTop: 8, whiteSpace: "pre-wrap" }}>{m.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Paramètres SaaS */

type Settings = { maxWaitMinutes: number; activeCities: string[]; requireRcIceVerification: boolean; allowGuestBooking: boolean; whatsappDispatch: boolean };

export function SettingsTab() {
  const { data, reload } = useApi<{ settings: Settings }>("/api/admin/settings");
  if (!data) return <Loading />;
  return <SettingsForm initial={data.settings} onSaved={reload} />;
}

function SettingsForm({ initial, onSaved }: { initial: Settings; onSaved: () => void }) {
  const { busy, run } = useAdminAction(onSaved);
  const [s, setS] = useState(initial);
  const [cities, setCities] = useState(initial.activeCities.join(", "));
  return (
    <form className="surface surface-pad form-stack" style={{ maxWidth: 780 }}
      onSubmit={(e) => {
        e.preventDefault();
        run(() => api("/api/admin/settings", {
          method: "PATCH",
          body: { ...s, activeCities: cities.split(",").map((c) => c.trim()).filter(Boolean) },
        }), "Configuration plateforme sauvegardée.");
      }}>
      <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Paramètres globaux de la plateforme</h3>
      <div className="form-row-2">
        <div>
          <label className="field-label">Seuil SLA attente maximale (minutes)</label>
          <input type="number" min={5} max={30} className="input-field" value={s.maxWaitMinutes} onChange={(e) => setS({ ...s, maxWaitMinutes: Number(e.target.value) || 10 })} />
        </div>
        <div>
          <label className="field-label">Villes ouvertes au pilote</label>
          <input className="input-field" value={cities} onChange={(e) => setCities(e.target.value)} />
        </div>
      </div>
      <div>
        <Toggle label="Vérification RC & ICE obligatoire" hint="Les établissements non vérifiés restent visibles mais ne peuvent pas recevoir de réservations"
          checked={s.requireRcIceVerification} onChange={(v) => setS({ ...s, requireRcIceVerification: v })} />
        <Toggle label="Réservation invité sans compte préalable" hint="Permet de réserver en moins de 60 s : le profil client est créé avec la réservation"
          checked={s.allowGuestBooking} onChange={(v) => setS({ ...s, allowGuestBooking: v })} />
        <Toggle label="Dispatch WhatsApp automatique" hint="Notifications bidirectionnelles client / prestataire (nécessite le raccordement WhatsApp Business API)"
          checked={s.whatsappDispatch} onChange={(v) => setS({ ...s, whatsappDispatch: v })} />
      </div>
      <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>Sauvegarder la configuration</button>
    </form>
  );
}
