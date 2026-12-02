"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { DayPicker, Loading, SlotButton } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { IMG_MAP, todayLocalClient, dayLabel, type ProviderDTO } from "@/lib/client";

type Review = { clientName: string; serviceName: string; score: number; comment: string; date: string };

export function ProviderDetails({ id }: { id: string }) {
  const { openLegal } = useApp();
  const router = useRouter();
  const [date, setDate] = useState(todayLocalClient());
  const { data, loading, error } = useApi<{ provider: ProviderDTO; reviews: Review[] }>(`/api/providers/${id}?date=${date}`);

  if (error) {
    return (
      <div className="container page-shell">
        <div className="surface surface-pad" style={{ textAlign: "center" }}>
          <p style={{ fontWeight: 600 }}>{error}</p>
          <Link href="/marketplace" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }}>Retour au Marketplace</Link>
        </div>
      </div>
    );
  }
  if (!data) return <Loading />;
  const { provider: p, reviews } = data;
  const book = (q = "") => router.push(`/reserver?provider=${p.id}&date=${date}${q}`);

  return (
    <div className="container page-shell">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <Link href="/marketplace" className="btn btn-secondary btn-sm"><Icon name="arrow-left" /> Retour au Marketplace</Link>
        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Marketplace / {p.city} / <strong style={{ color: "var(--navy-900)" }}>{p.name}</strong>
        </div>
      </div>

      <section className="details-hero">
        <div className="details-hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG_MAP[p.type] || "/assets/hero-auto.jpg"} alt={p.name} />
        </div>
        <div className="space-y-3">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="eyebrow eyebrow-light">{p.typeLabel} · {p.city}</span>
            {p.verified ? (
              <span className="badge badge-success"><Icon name="shield-check" /> Établissement vérifié</span>
            ) : (
              <span className="badge badge-amber">Audit en cours</span>
            )}
            <span className="badge badge-gold tabular-nums">★ {p.rating} ({p.reviewsCount} avis)</span>
          </div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.02em" }}>{p.name}</h1>
          <p style={{ fontSize: 14, color: "#CBD5E1" }}>{p.equipment}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13, color: "#E2E8F0" }}>
            <span><strong>Adresse :</strong> {p.address}</span>
            <span><strong>Horaires :</strong> {p.hours}</span>
            <span><strong>Inspecté le :</strong> {p.legal.inspectedAt}</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 6 }}>
            <button type="button" className="btn btn-gold" onClick={() => book()}>
              <Icon name="calendar-check" /> Réserver un créneau ({p.openSlots} dispos)
            </button>
            <button type="button" className="btn btn-outline-light" onClick={() => openLegal(p)}>
              <Icon name="file-badge" /> Voir Dossier Légal
            </button>
          </div>
        </div>
      </section>

      <div className="details-grid">
        <div className="space-y-4">
          <div className="surface surface-pad">
            <div className="panel-head">
              <div><h3>Forfaits &amp; Tarifs garantis</h3><p>Prix TTC fixes sans supplément non validé</p></div>
              <span className="badge badge-success">Prix ferme</span>
            </div>
            <div className="space-y-2">
              {p.packages.map((k) => (
                <div key={k.id} className="detail-row-card">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--navy-900)" }}>{k.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Durée estimée : {k.duration} min · Capacité : {k.capacity} poste(s)</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <strong className="tabular-nums" style={{ fontSize: 15, color: "var(--navy-900)" }}>{k.price} DH</strong>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => book(`&package=${k.id}`)}>Choisir</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface surface-pad">
            <div className="panel-head">
              <div><h3>Créneaux disponibles · {dayLabel(date)}</h3><p>Cliquez sur une heure pour lancer la réservation</p></div>
              <span className="badge badge-navy tabular-nums">{p.openSlots} ouverts</span>
            </div>
            <div style={{ marginBottom: 12 }}><DayPicker value={date} onChange={setDate} /></div>
            {loading && <p className="form-hint">Actualisation…</p>}
            {p.slots.length ? (
              <div className="slot-grid">
                {p.slots.map((s) => (
                  <SlotButton key={s.id} s={s} onClick={() => book(`&slot=${s.id}`)} />
                ))}
              </div>
            ) : (
              <p className="form-hint">Aucun créneau publié pour cette journée.</p>
            )}
          </div>

          <div className="surface surface-pad">
            <div className="panel-head">
              <div><h3>Avis clients vérifiés H+2</h3><p>Publiés uniquement après prestation clôturée</p></div>
              <span className="badge badge-gold tabular-nums">★ {p.rating} / 5</span>
            </div>
            {reviews.length === 0 ? (
              <p style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
                Aucun avis détaillé pour le moment. Note globale vérifiée : {p.rating}/5 sur {p.reviewsCount} prestations.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r, i) => (
                  <div key={i} className="detail-row-card">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                        {r.clientName} · <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>{r.serviceName} · {r.date}</span>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>« {r.comment} »</p>
                    </div>
                    <span className="badge badge-success tabular-nums">{r.score}/10</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="surface surface-pad">
            <div className="panel-head">
              <h3>Identité Juridique</h3>
              {p.verified ? <span className="badge badge-success">Conforme</span> : <span className="badge badge-amber">En attente</span>}
            </div>
            <div className="space-y-3" style={{ fontSize: 13 }}>
              {[
                ["Registre de Commerce", p.legal.rc],
                ["Identifiant Commun (ICE)", p.legal.ice],
                ["Patente / Taxe Pro", p.legal.patente || "—"],
                ["Agrément / Charte", p.legal.agrement || "—"],
                ["Assurance RC Pro", p.legal.insurance || "—"],
              ].map(([k, v], i, arr) => (
                <div key={k} style={i < arr.length - 1 ? { borderBottom: "1px solid var(--border-hairline)", paddingBottom: 8 } : undefined}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{k}</div>
                  <div className="tabular-nums" style={{ fontWeight: 600, color: "var(--navy-900)" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface surface-pad">
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--navy-900)", marginBottom: 12 }}>Certificats ({p.legal.certs.length})</h3>
            <div className="space-y-2">
              {p.legal.certs.map((c) => (
                <div key={c.ref + c.title} className="detail-row-card">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{c.title}</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Réf : <code>{c.ref}</code></div>
                  </div>
                  <span className={`badge ${c.status === "En attente" ? "badge-amber" : "badge-success"}`}>{c.status}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
