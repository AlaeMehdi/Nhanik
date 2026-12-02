"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { ProviderCard, SlotButton, Loading } from "../ui";
import { useApi } from "@/lib/hooks";
import { discounted, HOME_BY_ROLE, type ProviderDTO } from "@/lib/client";

/* ---------------------------------------------------------------- Héro : CTA */

export function HeroCtas() {
  const { t, openAuth, user } = useApp();
  const router = useRouter();
  return (
    <div className="hero-ctas">
      <Link href="/reserver" className="btn btn-gold btn-lg">
        <Icon name="calendar-check" />
        <span>{t("heroCtaBook")}</span>
      </Link>
      <button
        type="button"
        className="btn btn-outline-light btn-lg"
        onClick={() => (user?.role === "PROVIDER" ? router.push("/espace-pro") : openAuth("provider", "login"))}
      >
        <Icon name="layout-dashboard" />
        <span>{t("heroCtaPro")}</span>
      </button>
    </div>
  );
}

export function HeroBadge() {
  const { t } = useApp();
  return <span>{t("heroBadge")}</span>;
}

/* ---------------------------------------------------------------- Héro : scène 3D */

const HOTSPOTS = {
  lavage: { kicker: "PILOTE ACTIF · PHASE 1", title: "Lavage Automobile", sub: "Dès 40 DH · 20–55 min · Heures creuses -15 %", label: "Lavage", pos: { left: "65%", top: "53%" } },
  garage: { kicker: "PHASE 2 · FORFAITS FERMES", title: "Entretien & Vidange", sub: "Dès 180 DH · Diagnostic OBD2 & Vidange 5W30", label: "Vidange", pos: { left: "25%", top: "50%" } },
  visite: { kicker: "PHASE 3 · AGRÉÉ NARSA", title: "Visite Technique", sub: "Tarif réglementé 360 DH · 25 min sans file", label: "Visite NARSA", pos: { left: "51%", top: "33%" } },
  plaques: { kicker: "PHASE 3 · POSE EXPRESS", title: "Plaques & Pose", sub: "Dès 140 DH · Aluminium ou Plexiglas en 15 min", label: "Plaques", pos: { left: "16%", top: "64%" } },
} as const;
type HsKey = keyof typeof HOTSPOTS;

export function HeroStage() {
  const [active, setActive] = useState<HsKey>("lavage");
  const [tilt, setTilt] = useState<Record<string, string>>({});
  const ref = useRef<HTMLDivElement>(null);
  const data = HOTSPOTS[active];

  function onMove(e: React.MouseEvent) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ "--ry": `${(nx * 9).toFixed(2)}deg`, "--rx": `${(-ny * 7).toFixed(2)}deg`, "--px": `${(nx * 10).toFixed(1)}px`, "--py": `${(ny * 8).toFixed(1)}px` });
  }

  return (
    <div className="hero-3d-stage" ref={ref} style={tilt as CSSProperties} onMouseMove={onMove} onMouseLeave={() => setTilt({})}>
      <div className="hero-3d-glow" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/hero-3d-car.png" alt="Véhicule 3D NHANIK — Suivi et entretien automobile au Maroc" className="hero-3d-img" />
      {(Object.keys(HOTSPOTS) as HsKey[]).map((k) => (
        <button
          key={k}
          type="button"
          className={`hero-hotspot ${active === k ? "active" : ""}`}
          style={HOTSPOTS[k].pos}
          aria-label={HOTSPOTS[k].title}
          onClick={() => setActive(k)}
          onMouseEnter={() => setActive(k)}
        >
          <span className="hotspot-ring" />
          <span className="hotspot-core" />
          <span className="hotspot-label">{HOTSPOTS[k].label}</span>
        </button>
      ))}
      <div className="hero-glass-hud">
        <div className="hud-head">
          <span className="hud-kicker">{data.kicker}</span>
          <span className="hud-live"><span className="live-dot" /> Dispo live</span>
        </div>
        <div className="hud-body">
          <div>
            <div className="hud-title">{data.title}</div>
            <div className="hud-sub">{data.sub}</div>
          </div>
          <Link href={`/marketplace?type=${active}`} className="btn btn-gold btn-sm">
            Réserver <Icon name="arrow-right" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Statistiques animées */

const STATS = [
  { tag: "Sans rendez-vous", value: 72.7, key: "kpi1" },
  { tag: "Trajets inutiles", value: 47.8, key: "kpi2" },
  { tag: "Opacité tarifaire", value: 71.1, key: "kpi3" },
  { tag: "Adoption pilote", value: 94.3, key: "kpi4" },
] as const;

function Counter({ target }: { target: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [val, setVal] = useState(target);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    let raf = 0;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 850);
        setVal(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.2 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target]);
  return (
    <div ref={ref} className="stat-value tabular-nums">
      {val.toFixed(1).replace(".", ",")} %
    </div>
  );
}

export function StatsGrid() {
  const { t } = useApp();
  return (
    <div className="stats-grid">
      {STATS.map((s) => (
        <div key={s.key} className="stat-cell">
          <span className="stat-tag">{s.tag}</span>
          <Counter target={s.value} />
          <p className="stat-desc">{t(s.key)}</p>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Prestataires + simulateur */

export function FeaturedProviders() {
  const { data, loading } = useApi<{ providers: ProviderDTO[] }>("/api/providers");
  if (loading && !data) return <Loading />;
  const featured = (data?.providers ?? []).filter((p) => p.verified).sort((a, b) => b.rating - a.rating).slice(0, 3);
  return (
    <div className="featured-grid">
      {featured.map((p) => (
        <ProviderCard key={p.id} p={p} compact />
      ))}
    </div>
  );
}

export function InteractivePreview() {
  const { data, loading } = useApi<{ providers: ProviderDTO[] }>("/api/providers");
  const router = useRouter();
  const [provId, setProvId] = useState<string | null>(null);
  const [pkgId, setPkgId] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  const verified = (data?.providers ?? []).filter((p) => p.verified);
  if (!verified.length) return null;
  const prov = verified.find((p) => p.id === provId) ?? verified[0];
  const pkg = prov.packages.find((k) => k.id === pkgId) ?? prov.packages[0];
  const openSlots = prov.slots.filter((s) => s.status === "open");
  const slot = openSlots.find((s) => s.id === slotId) ?? openSlots[0] ?? null;
  const price = pkg ? discounted(pkg.price, slot?.discount ?? 0) : 0;
  const shown = prov.slots.filter((s) => s.status !== "past").slice(0, 4);

  return (
    <div className="interactive-preview-shell">
      <div className="preview-control-card form-stack">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--navy-900)" }}>1. Paramétrez votre besoin</h3>
          <span className="badge badge-navy">Temps réel</span>
        </div>
        <div>
          <label className="field-label">Centre vérifié</label>
          <select className="select-input" value={prov.id} onChange={(e) => { setProvId(e.target.value); setPkgId(null); setSlotId(null); }}>
            {verified.map((p) => (
              <option key={p.id} value={p.id}>{p.name} — {p.city} ({p.typeLabel})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label">Forfait à prix ferme</label>
          <select className="select-input" value={pkg?.id} onChange={(e) => setPkgId(e.target.value)}>
            {prov.packages.map((k) => (
              <option key={k.id} value={k.id}>{k.name} · {k.price} DH ({k.duration} min)</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label">Créneau garanti aujourd’hui ({openSlots.length} libres)</label>
          {shown.length ? (
            <div className="slot-grid">
              {shown.map((s) => (
                <SlotButton key={s.id} s={s} selected={slot?.id === s.id} onClick={() => setSlotId(s.id)} />
              ))}
            </div>
          ) : (
            <p className="form-hint">Plus de créneau aujourd’hui — d’autres jours sont disponibles à la réservation.</p>
          )}
        </div>
      </div>

      <div className="preview-output-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18, background: "var(--navy-900)", color: "#fff", borderColor: "var(--navy-800)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <span className="eyebrow eyebrow-light">2. Aperçu du ticket garanti</span>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginTop: 4 }}>{prov.name}</h3>
            <p style={{ fontSize: 13, color: "#CBD5E1", marginTop: 2 }}>{prov.address} · {prov.legal.rc.split("·")[0]}</p>
          </div>
          <span className="badge badge-gold">Zéro prépaiement</span>
        </div>
        <div style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: 16, display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11.5, color: "#94A3B8" }}>Prestation</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>{pkg?.name}</div>
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: "#94A3B8" }}>Heure &amp; Durée</div>
            <div className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>{slot ? slot.time : "—"} · {pkg?.duration} min</div>
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: "#94A3B8" }}>Tarif ferme TTC</div>
            <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, color: "var(--gold-400)", marginTop: 2 }}>
              {price} DH {slot?.discount ? <span style={{ fontSize: 11, color: "#6EE7B7" }}>(-{slot.discount}%)</span> : null}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <span style={{ fontSize: 12.5, color: "#CBD5E1" }}>
            Attente max garantie : <strong>&lt; {prov.waitGuaranteeMin} min</strong> · Suivi live inclus
          </span>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => router.push(`/reserver?provider=${prov.id}${pkg ? `&package=${pkg.id}` : ""}${slot ? `&slot=${slot.id}` : ""}`)}
          >
            Finaliser cette réservation <Icon name="arrow-right" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Double CTA */

export function DualCta() {
  const { openAuth, user } = useApp();
  const router = useRouter();
  const go = (role: "client" | "provider", mode: "login" | "register") => {
    const r = role === "client" ? "CLIENT" : "PROVIDER";
    if (user?.role === r) router.push(HOME_BY_ROLE[r]);
    else openAuth(role, mode);
  };
  return (
    <div className="dual-cta" style={{ marginTop: 48 }}>
      <div className="cta-card cta-card-navy">
        <div>
          <span className="eyebrow eyebrow-light">Pour les automobilistes</span>
          <h3>Fini les déplacements pour rien</h3>
          <p style={{ color: "#CBD5E1", marginTop: 8 }}>Enregistrez votre véhicule en 30 secondes, réservez à l’heure exacte et suivez l’intervention en direct.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-gold" onClick={() => go("client", "register")}>Créer mon profil Client</button>
          <button type="button" className="btn btn-outline-light" onClick={() => go("client", "login")}>Accéder à mon espace</button>
        </div>
      </div>
      <div className="cta-card cta-card-white">
        <div>
          <span className="eyebrow">Pour les professionnels auto</span>
          <h3>Lissez vos heures creuses</h3>
          <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>Publiez vos créneaux, mettez en valeur vos certificats RC/ICE et pilotez votre atelier depuis une console B2B dédiée.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={() => go("provider", "register")}>Inscrire mon établissement</button>
          <button type="button" className="btn btn-secondary" onClick={() => go("provider", "login")}>Console Pro</button>
        </div>
      </div>
    </div>
  );
}
