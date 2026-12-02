"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppProvider";
import { DayPicker, Loading } from "@/components/ui";
import { Toggle } from "@/components/Workspace";
import { useApi } from "@/lib/hooks";
import { api, dayLabel, todayLocalClient, type ProviderDTO, type SlotDTO } from "@/lib/client";

/** Exécute une action API avec toast de succès / erreur. */
function useAction(onChange: () => void) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    try {
      await fn();
      toast(msg);
      onChange();
      return true;
    } catch (e) {
      toast(`⚠️ ${(e as Error).message}`);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

const num = (v: FormDataEntryValue | null) => Number(v) || 0;

/* ---------------------------------------------------------------- Services & Tarifs */

export function ServicesTab({ provider: p, onChange }: { provider: ProviderDTO; onChange: () => void }) {
  const { busy, run } = useAction(onChange);
  const [editing, setEditing] = useState<string | null>(null);

  function save(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () => api(`/api/pro/packages/${id}`, { method: "PATCH", body: { name: String(f.get("name")), price: num(f.get("price")), duration: num(f.get("duration")), capacity: num(f.get("capacity")) } }),
      `Forfait « ${f.get("name")} » mis à jour.`,
    ).then((ok) => ok && setEditing(null));
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    run(
      () => api("/api/pro/packages", { method: "POST", body: { name: String(f.get("name")), price: num(f.get("price")), duration: num(f.get("duration")), capacity: num(f.get("capacity")) } }),
      `Forfait « ${f.get("name")} » (${f.get("price")} DH) publié.`,
    ).then((ok) => ok && formEl.reset());
  }

  return (
    <div className="dash-split-2">
      <div className="surface surface-pad space-y-4">
        <div className="panel-head" style={{ marginBottom: 0 }}>
          <div><h3>Catalogue des forfaits ({p.packages.length})</h3><p>Prix fixes TTC publiés sur le Marketplace</p></div>
        </div>
        <div className="space-y-3">
          {p.packages.map((k) => (
            <div key={k.id} className="detail-row-card" style={{ flexDirection: "column", alignItems: "stretch" }}>
              {editing === k.id ? (
                <form className="form-stack" onSubmit={(e) => save(e, k.id)}>
                  <input name="name" className="input-field" defaultValue={k.name} required minLength={3} />
                  <div className="form-row-3">
                    <div><label className="field-label">Prix (DH)</label><input name="price" type="number" min={10} className="input-field" defaultValue={k.price} required /></div>
                    <div><label className="field-label">Durée (min)</label><input name="duration" type="number" min={5} className="input-field" defaultValue={k.duration} required /></div>
                    <div><label className="field-label">Capacité</label><input name="capacity" type="number" min={1} className="input-field" defaultValue={k.capacity} required /></div>
                  </div>
                  <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Annuler</button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Enregistrer</button>
                  </div>
                </form>
              ) : (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--navy-900)" }}>
                      {k.name}{" "}
                      {k.active ? <span className="badge badge-success" style={{ marginInlineStart: 6 }}>Actif</span> : <span className="badge badge-neutral" style={{ marginInlineStart: 6 }}>Désactivé</span>}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Durée : {k.duration} min · Capacité simultanée : {k.capacity} poste(s)</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <strong className="tabular-nums" style={{ fontSize: 15 }}>{k.price} DH</strong>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(k.id)}>Modifier</button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
                      onClick={() => run(() => api(`/api/pro/packages/${k.id}`, { method: "PATCH", body: { active: !k.active } }), `Forfait « ${k.name} » ${k.active ? "mis en pause" : "activé"}.`)}>
                      {k.active ? "Pause" : "Activer"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <form className="surface surface-pad form-stack" style={{ alignSelf: "start" }} onSubmit={create}>
        <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Créer un nouveau forfait</h3>
        <div><label className="field-label">Nom de la prestation *</label><input name="name" className="input-field" placeholder="Ex : Nettoyage Jantes & Optiques" required minLength={3} /></div>
        <div className="form-row-3">
          <div><label className="field-label">Tarif ferme (DH) *</label><input name="price" type="number" min={10} className="input-field" placeholder="120" required /></div>
          <div><label className="field-label">Durée (min) *</label><input name="duration" type="number" min={5} className="input-field" defaultValue={30} required /></div>
          <div><label className="field-label">Capacité postes</label><input name="capacity" type="number" min={1} className="input-field" defaultValue={2} required /></div>
        </div>
        <button type="submit" className="btn btn-gold" style={{ alignSelf: "flex-start" }} disabled={busy}>Publier le forfait</button>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------------- Disponibilités */

export function CalendarTab({ provider: p, templates, onChange }: { provider: ProviderDTO; templates: { time: string; discount: number }[]; onChange: () => void }) {
  const [date, setDate] = useState(todayLocalClient());
  const { data, reload } = useApi<{ slots: SlotDTO[] }>(`/api/pro/slots?date=${date}`);
  const refresh = () => {
    reload();
    onChange();
  };
  const { busy, run } = useAction(refresh);
  const [tpl, setTpl] = useState(templates);
  const [tplDirty, setTplDirty] = useState(false);

  const slots = data?.slots ?? [];
  const isToday = date === todayLocalClient();

  function addSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const time = String(f.get("time"));
    run(() => api("/api/pro/slots", { method: "POST", body: { date, time, discount: num(f.get("discount")) } }), `Créneau ${time} ajouté (${dayLabel(date)}).`)
      .then((ok) => ok && formEl.reset());
  }

  function slotClass(s: SlotDTO) {
    if (s.status === "past") return "locked";
    if (s.status === "closed") return "locked";
    if (s.booked > 0) return "selected";
    return s.offPeak ? "offpeak" : "";
  }

  return (
    <div className="space-y-4">
      <div className="surface surface-pad space-y-4">
        <div className="panel-head" style={{ marginBottom: 0 }}>
          <div>
            <h3>Calendrier des créneaux &amp; Heures creuses</h3>
            <p>Cliquez sur un créneau pour l’ouvrir ou le fermer côté client ({p.capacity} réservation(s) max par créneau)</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy}
              onClick={() => run(() => api("/api/pro/slots", { method: "PATCH", body: { date, status: "OPEN" } }), "Tous les créneaux de la journée ont été ouverts.")}>Tout ouvrir</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
              onClick={() => run(() => api("/api/pro/slots", { method: "PATCH", body: { date, status: "CLOSED" } }), "Créneaux de la journée fermés (les réservations existantes sont maintenues).")}>Tout fermer</button>
          </div>
        </div>
        <DayPicker value={date} onChange={setDate} days={14} />
        {!data ? (
          <Loading />
        ) : slots.length === 0 ? (
          <p className="form-hint">Aucun créneau pour cette journée. Ajoutez-en un ci-dessous ou complétez votre modèle de journée.</p>
        ) : (
          <div className="slot-grid-6">
            {slots.map((s) => (
              <button key={s.id} type="button" className={`slot-btn ${slotClass(s)}`} disabled={busy || s.status === "past"}
                title={s.status === "past" ? "Créneau passé" : s.status === "closed" ? "Cliquer pour ouvrir" : "Cliquer pour fermer"}
                onClick={() => run(
                  () => api(`/api/pro/slots/${s.id}`, { method: "PATCH", body: { status: s.status === "closed" ? "OPEN" : "CLOSED" } }),
                  `Créneau ${s.time} : ${s.status === "closed" ? "Ouvert" : "Fermé"}`,
                )}>
                <strong className="tabular-nums">{s.time}</strong>
                <small>
                  {s.status === "past" ? "Passé" : s.status === "closed" ? "Fermé" : s.status === "full" ? "Complet" : s.offPeak ? `Ouvert (-${s.discount}%)` : "Ouvert"}
                  {s.booked > 0 ? ` · ${s.booked}/${s.capacity}` : ""}
                </small>
              </button>
            ))}
          </div>
        )}
        <form className="form-stack" style={{ paddingTop: 16, borderTop: "1px solid var(--border-hairline)" }} onSubmit={addSlot}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "var(--navy-900)" }}>Ajouter un créneau · {dayLabel(date)}{isToday ? " (aujourd’hui)" : ""}</div>
          <div className="form-row-3">
            <div><label className="field-label">Heure *</label><input name="time" type="time" className="input-field" required /></div>
            <div>
              <label className="field-label">Tarification</label>
              <select name="discount" className="select-input" defaultValue="0">
                <option value="0">Tarif normal (0 %)</option>
                <option value="10">Heure creuse (-10 %)</option>
                <option value="15">Heure creuse (-15 %)</option>
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end" }}><button type="submit" className="btn btn-gold full-w" disabled={busy}>Ajouter le créneau</button></div>
          </div>
        </form>
      </div>

      <div className="surface surface-pad space-y-4">
        <div className="panel-head" style={{ marginBottom: 0 }}>
          <div>
            <h3>Modèle de journée</h3>
            <p>Créneaux créés automatiquement pour chaque nouvelle journée ouverte à la réservation (30 jours glissants)</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || !tplDirty}
            onClick={() => run(() => api("/api/pro/profile", { method: "PATCH", body: { slotTemplates: tpl } }), "Modèle de journée enregistré.").then((ok) => ok && setTplDirty(false))}>
            Enregistrer le modèle
          </button>
        </div>
        <div className="space-y-2">
          {tpl.map((t, i) => (
            <div key={i} className="detail-row-card">
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input type="time" className="input-field" style={{ width: 130 }} value={t.time}
                  onChange={(e) => { setTpl(tpl.map((x, j) => (j === i ? { ...x, time: e.target.value } : x))); setTplDirty(true); }} />
                <select className="select-input" style={{ width: "auto" }} value={t.discount}
                  onChange={(e) => { setTpl(tpl.map((x, j) => (j === i ? { ...x, discount: Number(e.target.value) } : x))); setTplDirty(true); }}>
                  <option value={0}>Tarif normal</option>
                  <option value={10}>Heure creuse -10 %</option>
                  <option value={15}>Heure creuse -15 %</option>
                </select>
              </div>
              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => { setTpl(tpl.filter((_, j) => j !== i)); setTplDirty(true); }}>Retirer</button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setTpl([...tpl, { time: "12:00", discount: 0 }]); setTplDirty(true); }}>+ Ajouter une heure au modèle</button>
        </div>
        <p className="form-hint">Les journées déjà générées ne sont pas modifiées : utilisez le calendrier ci-dessus pour les ajuster.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Profil légal */

export function LegalTab({ provider: p, onChange }: { provider: ProviderDTO; onChange: () => void }) {
  const { busy, run } = useAction(onChange);
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    run(() => api("/api/pro/profile", { method: "PATCH", body: f }), "Fiche légale mise à jour.");
  }
  return (
    <div className="dash-split-2">
      <form className="surface surface-pad form-stack" onSubmit={save}>
        <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Identité commerciale &amp; conformité</h3>
        <div className="form-row-2">
          <div><label className="field-label">Nom commercial</label><input name="name" className="input-field" defaultValue={p.name} required /></div>
          <div><label className="field-label">Adresse</label><input name="address" className="input-field" defaultValue={p.address} required /></div>
        </div>
        <div className="form-row-2">
          <div><label className="field-label">Registre de Commerce (RC)</label><input name="rc" className="input-field" defaultValue={p.legal.rc} required /></div>
          <div><label className="field-label">ICE (15 chiffres)</label><input name="ice" className="input-field" defaultValue={p.legal.ice} pattern="\d{15}" required /></div>
        </div>
        <div className="form-row-2">
          <div><label className="field-label">Patente</label><input name="patente" className="input-field" defaultValue={p.legal.patente} /></div>
          <div><label className="field-label">Agrément / Charte</label><input name="agrement" className="input-field" defaultValue={p.legal.agrement} /></div>
        </div>
        <div className="form-row-2">
          <div><label className="field-label">Assurance RC Pro</label><input name="insurance" className="input-field" defaultValue={p.legal.insurance} /></div>
          <div><label className="field-label">Équipement (affiché publiquement)</label><input name="equipment" className="input-field" defaultValue={p.equipment} /></div>
        </div>
        <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>Mettre à jour ma fiche légale</button>
      </form>
      <div className="surface surface-pad space-y-3">
        <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Certificats déposés ({p.legal.certs.length})</h3>
        {p.legal.certs.map((c) => (
          <div key={c.ref + c.title} className="detail-row-card">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{c.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Réf : <code>{c.ref}</code></div>
            </div>
            <span className={`badge ${c.status === "En attente" ? "badge-amber" : "badge-success"}`}>{c.status}</span>
          </div>
        ))}
        <p className="form-hint">Les certificats sont validés par l’équipe NHANIK lors de l’audit terrain.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Paramètres */

export function SettingsTab({ provider: p, onChange }: { provider: ProviderDTO; onChange: () => void }) {
  const { busy, run } = useAction(onChange);
  const [s, setS] = useState({
    hours: p.hours,
    capacity: p.capacity,
    bufferMin: p.settings.bufferMin,
    autoConfirm: p.settings.autoConfirm,
    whatsappAlerts: p.settings.whatsappAlerts,
    offPeakDiscountEnabled: p.settings.offPeakDiscountEnabled,
  });
  return (
    <form className="surface surface-pad form-stack" style={{ maxWidth: 760 }}
      onSubmit={(e) => { e.preventDefault(); run(() => api("/api/pro/profile", { method: "PATCH", body: s }), "Paramètres établissement enregistrés."); }}>
      <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Paramètres de l’établissement</h3>
      <div className="form-row-3">
        <div><label className="field-label">Horaires d’ouverture</label><input className="input-field" value={s.hours} onChange={(e) => setS({ ...s, hours: e.target.value })} /></div>
        <div><label className="field-label">Postes / Ponts simultanés</label><input type="number" min={1} className="input-field" value={s.capacity} onChange={(e) => setS({ ...s, capacity: Number(e.target.value) || 1 })} /></div>
        <div><label className="field-label">Battement inter-RDV (min)</label><input type="number" min={0} className="input-field" value={s.bufferMin} onChange={(e) => setS({ ...s, bufferMin: Number(e.target.value) || 0 })} /></div>
      </div>
      <div>
        <Toggle label="Confirmation automatique des créneaux" hint="Bloque instantanément la piste dès qu’un conducteur réserve" checked={s.autoConfirm} onChange={(v) => setS({ ...s, autoConfirm: v })} />
        <Toggle label="Alertes WhatsApp automatiques" hint="Rappels H-1 et notification « Véhicule prêt » (activation lors du raccordement WhatsApp Business)" checked={s.whatsappAlerts} onChange={(v) => setS({ ...s, whatsappAlerts: v })} />
        <Toggle label="Remises heures creuses actives" hint="Applique les remises -10 % / -15 % définies sur vos créneaux calmes" checked={s.offPeakDiscountEnabled} onChange={(v) => setS({ ...s, offPeakDiscountEnabled: v })} />
      </div>
      <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>Enregistrer les paramètres</button>
    </form>
  );
}
