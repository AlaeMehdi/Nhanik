"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { ChartConfiguration } from "chart.js";
import { Icon } from "./Icon";
import { useApp } from "./AppProvider";
import {
  IMG_MAP, STAGE_BADGES, NEXT_STAGE, addDaysClient, dayLabel, discounted, todayLocalClient,
  type BookingDTO, type ProviderDTO, type SlotDTO, type Stage,
} from "@/lib/client";

export function Loading({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="page-loading">
      <Icon name="loader" size={18} /> {label}
    </div>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  const [lbl, cls] = STAGE_BADGES[stage] ?? STAGE_BADGES.confirmed;
  return <span className={`badge ${cls}`}>{lbl}</span>;
}

export function StageStepper({ stage }: { stage: Stage }) {
  const order: Stage[] = ["confirmed", "checked_in", "in_progress", "ready"];
  const idx = stage === "completed" ? 4 : order.indexOf(stage);
  const labels = ["1. Confirmé", "2. Pris en charge", "3. En traitement", "4. Véhicule prêt"];
  return (
    <div className="stepper-bar">
      {labels.map((l, i) => (
        <div key={l} className={`st-step ${i < idx ? "done" : i === idx ? "now" : ""}`}>{l}</div>
      ))}
    </div>
  );
}

export function NextStageButton({ b, onAdvance, busy }: { b: BookingDTO; onAdvance: (id: string, next: Stage) => void; busy?: boolean }) {
  const n = NEXT_STAGE[b.stage];
  if (!n) return null;
  return (
    <button type="button" className={`btn ${n.cls} btn-sm`} disabled={busy} onClick={() => onAdvance(b.id, n.next)}>
      {n.label}
    </button>
  );
}

/** Graphique Chart.js (chargé dynamiquement côté navigateur). */
type AnyChart = ChartConfiguration<"line"> | ChartConfiguration<"bar"> | ChartConfiguration<"doughnut">;

export function ChartCanvas({ config }: { config: AnyChart }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const json = JSON.stringify(config);
  useEffect(() => {
    let chart: { destroy: () => void } | null = null;
    let cancelled = false;
    import("chart.js/auto").then(({ default: Chart }) => {
      if (cancelled || !ref.current) return;
      chart = new Chart(ref.current, JSON.parse(json));
    });
    return () => {
      cancelled = true;
      chart?.destroy();
    };
  }, [json]);
  return (
    <div className="chart-box">
      <canvas ref={ref} />
    </div>
  );
}

export function slotLabel(s: SlotDTO, basePrice?: number) {
  if (s.status === "past") return "Passé";
  if (s.status === "closed") return "Fermé";
  if (s.status === "full") return "Complet";
  if (basePrice != null) return `${discounted(basePrice, s.discount)} DH${s.discount ? ` (-${s.discount}%)` : ""}`;
  return s.discount ? `-${s.discount}% Heure creuse` : "Disponible";
}

export function SlotButton({ s, selected, onClick, basePrice }: { s: SlotDTO; selected?: boolean; onClick?: () => void; basePrice?: number }) {
  const open = s.status === "open";
  const cls = !open ? "locked" : selected ? "selected" : s.offPeak ? "offpeak" : "";
  return (
    <button type="button" className={`slot-btn ${cls} ${s.status}`} disabled={!open} onClick={onClick}>
      <strong className="tabular-nums">{s.time}</strong>
      <small className="tabular-nums">{slotLabel(s, basePrice)}</small>
    </button>
  );
}

/** Sélecteur de jour : aujourd'hui + 6 jours. */
export function DayPicker({ value, onChange, days = 7 }: { value: string; onChange: (d: string) => void; days?: number }) {
  const today = todayLocalClient();
  return (
    <div className="day-tabs" role="tablist" aria-label="Choisir le jour">
      {Array.from({ length: days }, (_, i) => addDaysClient(today, i)).map((d) => (
        <button key={d} type="button" role="tab" aria-selected={d === value} className={`day-tab ${d === value ? "active" : ""}`} onClick={() => onChange(d)}>
          {dayLabel(d, today)}
        </button>
      ))}
    </div>
  );
}

export function ProviderCard({ p, highlighted, compact }: { p: ProviderDTO; highlighted?: boolean; compact?: boolean }) {
  const { openLegal } = useApp();
  const pkgs = p.packages.slice(0, 3);
  return (
    <article className={`prov-card ${highlighted ? "highlighted" : ""}`}>
      <Link href={`/prestataires/${p.id}`} className="prov-media" style={{ display: "block" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG_MAP[p.type] || "/assets/hero-auto.jpg"} alt={p.name} loading="lazy" />
        <div className="prov-media-top">
          {p.verified ? (
            <span className="badge badge-success"><Icon name="shield-check" /> Vérifié RC &amp; ICE</span>
          ) : (
            <span className="badge badge-amber"><Icon name="clock" /> Audit en cours</span>
          )}
          <span className="badge badge-gold tabular-nums">★ {p.rating} ({p.reviewsCount})</span>
        </div>
      </Link>

      <div className="prov-body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div>
            <div className="eyebrow" style={{ fontSize: 11 }}>{p.typeLabel} · {p.city}</div>
            <h3 className="prov-title" style={{ marginTop: 2 }}>
              <Link href={`/prestataires/${p.id}`} style={{ color: "inherit", textDecoration: "none" }}>{p.name}</Link>
            </h3>
          </div>
          {!compact && (
            <span className={`badge ${p.openSlots ? "badge-navy" : "badge-neutral"} tabular-nums`}>
              {p.openSlots} créneau{p.openSlots > 1 ? "x" : ""}
            </span>
          )}
        </div>
        <div className="prov-meta-list">
          <div className="prov-meta-item"><Icon name="map-pin" /><span>{p.address}</span></div>
          <div className="prov-meta-item">
            <Icon name="clock" />
            <span>{compact ? `${p.openSlots} créneau(x) libre(s)` : p.hours} · Attente &lt; {p.waitGuaranteeMin} min</span>
          </div>
          {!compact && <div className="prov-meta-item"><Icon name="wrench" /><span>{p.equipment}</span></div>}
        </div>
        {!compact && (
          <div className="prov-packages-mini">
            {pkgs.map((k) => (
              <div key={k.id} className="prov-pkg-line">
                <span>{k.name} ({k.duration} min)</span>
                <strong className="tabular-nums">{k.price} DH</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="prov-footer">
        {compact ? (
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Dès <strong className="tabular-nums" style={{ color: "var(--navy-900)" }}>{p.minPrice} DH</strong>
          </span>
        ) : (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => openLegal(p)}>
            <Icon name="file-badge" /> Fiche Légale
          </button>
        )}
        <div style={{ display: "flex", gap: 6 }}>
          <Link href={`/prestataires/${p.id}`} className="btn btn-secondary btn-sm">{compact ? "Profil" : "Profil complet"}</Link>
          <Link href={`/reserver?provider=${p.id}`} className="btn btn-primary btn-sm">Réserver</Link>
        </div>
      </div>
    </article>
  );
}
