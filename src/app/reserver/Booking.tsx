"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { DayPicker, Loading, SlotButton } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { api, ApiError, dayLabel, discounted, todayLocalClient, type BookingDTO, type ProviderDTO } from "@/lib/client";

type Meta = { allowGuestBooking: boolean; requireRcIceVerification: boolean; maxWaitMinutes: number };

export function Booking() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user, openAuth, openLegal, refreshUser, toast } = useApp();

  const [date, setDate] = useState(sp.get("date") || todayLocalClient());
  const [provId, setProvId] = useState<string | null>(sp.get("provider"));
  const [pkgId, setPkgId] = useState<string | null>(sp.get("package"));
  const [slotId, setSlotId] = useState<string | null>(sp.get("slot"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = useApi<Meta>("/api/meta");
  const { data, loading, reload } = useApi<{ providers: ProviderDTO[] }>(`/api/providers?date=${date}`);
  const providers = useMemo(() => data?.providers ?? [], [data]);

  const prov = providers.find((p) => p.id === provId) ?? providers.find((p) => p.verified) ?? providers[0];
  const pkg = prov?.packages.find((k) => k.id === pkgId) ?? prov?.packages[0];
  const slot = prov?.slots.find((s) => s.id === slotId && s.status === "open") ?? null;
  const discount = slot?.discount ?? 0;
  const finalPrice = pkg ? discounted(pkg.price, discount) : 0;
  const blocked = Boolean(meta.data?.requireRcIceVerification && prov && !prov.verified);

  // Valeurs par défaut du formulaire pour un client connecté
  const isClient = user?.role === "CLIENT";
  const vehicles = isClient ? user.vehicles : [];
  const vLabel = (v: { brand: string; plate: string }) => `${v.brand} · ${v.plate}`;
  const [form, setForm] = useState({ name: "", phone: "", vehicle: "", email: "", password: "" });
  useEffect(() => {
    if (isClient) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- pré-remplissage à la connexion
      setForm((f) => ({ ...f, name: user.name, phone: user.phone ?? "", vehicle: vehicles[0] ? vLabel(vehicles[0]) : f.vehicle }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if ((loading && !data) || !meta.data) return <Loading />;
  if (!prov) return <p className="empty-state">Aucun prestataire disponible pour le moment.</p>;

  const guest = !user;
  const canGuest = meta.data.allowGuestBooking;
  const wrongRole = user && !isClient;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!slot) return setError("Veuillez sélectionner un créneau horaire disponible.");
    if (!pkg) return setError("Choisissez un forfait.");
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ booking: BookingDTO }>("/api/bookings", {
        method: "POST",
        body: {
          providerId: prov!.id,
          packageId: pkg.id,
          slotId: slot.id,
          clientName: form.name,
          clientPhone: form.phone,
          vehicleLabel: form.vehicle,
          ...(guest ? { account: { password: form.password, email: form.email, city: prov!.city } } : {}),
        },
      });
      await refreshUser();
      toast(`✅ Réservation ${res.booking.ref} confirmée pour ${res.booking.dateLabel} à ${res.booking.time} !`);
      router.push("/espace-client");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError && err.status === 409) {
        setSlotId(null);
        reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="booking-layout">
      <div className="surface surface-pad form-stack">
        <div className="form-row-2">
          <div>
            <label className="field-label">1. Prestataire</label>
            <select className="select-input" value={prov.id} onChange={(e) => { setProvId(e.target.value); setPkgId(null); setSlotId(null); }}>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.city} · {p.typeLabel}){p.verified ? "" : " — audit en cours"}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">2. Forfait (prix ferme TTC)</label>
            <select className="select-input" value={pkg?.id ?? ""} onChange={(e) => setPkgId(e.target.value)}>
              {prov.packages.map((k) => (
                <option key={k.id} value={k.id}>{k.name} — {k.price} DH ({k.duration} min)</option>
              ))}
            </select>
          </div>
        </div>

        {blocked && (
          <p className="form-error">Cet établissement est en cours d’audit RC/ICE : les réservations ouvriront dès sa vérification par NHANIK.</p>
        )}

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
            <label className="field-label" style={{ marginBottom: 0 }}>3. Créneau garanti en direct ({prov.openSlots} libres)</label>
            <span style={{ fontSize: 12, color: "var(--gold-600)", fontWeight: 600 }}>Cases dorées = Heures creuses remisées</span>
          </div>
          <div style={{ marginBottom: 10 }}>
            <DayPicker value={date} onChange={(d) => { setDate(d); setSlotId(null); }} />
          </div>
          {prov.slots.length ? (
            <div className="slot-grid-6">
              {prov.slots.map((s) => (
                <SlotButton key={s.id} s={s} selected={slot?.id === s.id} basePrice={pkg?.price} onClick={() => setSlotId(s.id)} />
              ))}
            </div>
          ) : (
            <p className="form-hint">Aucun créneau publié pour cette journée.</p>
          )}
        </div>

        <hr style={{ border: "none", borderTop: "1px solid var(--border-hairline)" }} />

        {wrongRole ? (
          <p className="form-error">Vous êtes connecté avec un compte {user.role === "ADMIN" ? "Administration" : "Prestataire"}. Les réservations se font depuis un compte Client.</p>
        ) : guest && !canGuest ? (
          <div className="cert-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span>Connectez-vous ou créez votre espace client pour bloquer ce créneau.</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuth("client", "login", { onSuccess: () => {} })}>Se connecter</button>
          </div>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--navy-900)" }}>4. Coordonnées conducteur &amp; véhicule</div>
            {guest && (
              <p className="form-hint">
                Déjà client ?{" "}
                <button type="button" className="btn-link" onClick={() => openAuth("client", "login", { onSuccess: () => {} })}>Connectez-vous</button>{" "}
                pour retrouver vos véhicules. Sinon, votre espace client est créé avec cette réservation.
              </p>
            )}
            <div className="form-row-2">
              <div>
                <label className="field-label">Nom complet *</label>
                <input className="input-field" required value={form.name} onChange={set("name")} placeholder="Ex : Karim Bennani" />
              </div>
              <div>
                <label className="field-label">Téléphone WhatsApp *</label>
                <input type="tel" className="input-field" required value={form.phone} onChange={set("phone")} placeholder="06 61 23 45 67" />
              </div>
            </div>
            {vehicles.length > 1 && (
              <div>
                <label className="field-label">Choisir parmi mes véhicules enregistrés</label>
                <select className="select-input" value={form.vehicle} onChange={set("vehicle")}>
                  {vehicles.map((v) => <option key={v.id} value={vLabel(v)}>{v.brand} ({v.plate})</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="field-label">Véhicule &amp; Immatriculation *</label>
              <input className="input-field" required value={form.vehicle} onChange={set("vehicle")} placeholder="Ex : Dacia Duster · 48291 | أ | 26" />
            </div>
            {guest && (
              <div className="form-row-2">
                <div>
                  <label className="field-label">Email (optionnel)</label>
                  <input type="email" className="input-field" value={form.email} onChange={set("email")} placeholder="vous@mail.ma" />
                </div>
                <div>
                  <label className="field-label">Mot de passe de votre espace *</label>
                  <input type="password" className="input-field" required minLength={8} value={form.password} onChange={set("password")} autoComplete="new-password" placeholder="8 caractères minimum" />
                </div>
              </div>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, paddingTop: 6 }}>
              <button type="button" className="btn btn-secondary" onClick={() => openLegal(prov)}>
                <Icon name="file-badge" /> Fiche légale de {prov.name}
              </button>
              <button type="submit" className="btn btn-gold btn-lg" disabled={busy || blocked || !slot}>
                <Icon name="check-circle-2" /> {busy ? "Réservation…" : "Confirmer mon créneau garanti"}
              </button>
            </div>
          </form>
        )}
      </div>

      <aside className="surface surface-pad booking-summary-sticky space-y-4">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div>
            <span className="eyebrow">Récapitulatif garanti</span>
            <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--navy-900)", marginTop: 4 }}>
              <Link href={`/prestataires/${prov.id}`} style={{ color: "inherit" }}>{prov.name}</Link>
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{prov.address}</p>
          </div>
          {prov.verified ? <span className="badge badge-success">Vérifié</span> : <span className="badge badge-amber">Audit</span>}
        </div>
        <div style={{ borderTop: "1px solid var(--border-hairline)", borderBottom: "1px solid var(--border-hairline)", padding: "14px 0", display: "flex", flexDirection: "column", gap: 10, fontSize: 13.5 }}>
          <Row label="Prestation"><strong style={{ textAlign: "end" }}>{pkg?.name ?? "—"}</strong></Row>
          <Row label="Durée estimée"><strong className="tabular-nums">{pkg?.duration ?? "—"} min</strong></Row>
          <Row label="Créneau choisi"><strong className="tabular-nums">{slot ? `${dayLabel(date)} · ${slot.time}` : "À sélectionner"}</strong></Row>
          <Row label="Tarif de base"><span className="tabular-nums">{pkg?.price ?? 0} DH</span></Row>
          {discount > 0 && pkg && (
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--emerald-700)" }}>
              <span>Remise heure creuse (-{discount}%)</span>
              <strong className="tabular-nums">-{pkg.price - finalPrice} DH</strong>
            </div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontWeight: 600, color: "var(--navy-900)" }}>Total ferme TTC</span>
          <strong className="tabular-nums" style={{ fontSize: "1.5rem", color: "var(--navy-900)" }}>{finalPrice} DH</strong>
        </div>
        <div className="cert-box" style={{ padding: 12, fontSize: 12.5, color: "var(--navy-900)" }}>
          <strong>Paiement sur place après prestation.</strong> Prise en charge garantie en moins de {prov.waitGuaranteeMin} minutes dès votre arrivée.
        </div>
      </aside>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
      <span style={{ color: "var(--text-secondary)" }}>{label}</span>
      {children}
    </div>
  );
}
