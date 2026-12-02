"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { DayPicker, Loading, ProviderCard } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { todayLocalClient, type ProviderDTO } from "@/lib/client";

const TYPES = [
  { id: "all", label: "Tous les métiers" },
  { id: "lavage", label: "Lavage" },
  { id: "garage", label: "Garage / Vidange" },
  { id: "visite", label: "Visite Technique" },
  { id: "plaques", label: "Plaques" },
];
const ADV = [
  { id: "verified", label: "Vérifiés RC/ICE" },
  { id: "available", label: "Dispo ce jour" },
  { id: "offpeak", label: "Heures creuses (-10%/-15%)" },
];

export function Marketplace() {
  const sp = useSearchParams();
  const router = useRouter();
  const [date, setDate] = useState(todayLocalClient());
  const [type, setType] = useState(sp.get("type") ?? "all");
  const [city, setCity] = useState(sp.get("city") ?? "all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("recommended");
  const [adv, setAdv] = useState<string[]>([]);
  const [showMap, setShowMap] = useState(false);
  const [pin, setPin] = useState<string | null>(null);

  const { data, loading, error } = useApi<{ providers: ProviderDTO[] }>(`/api/providers?date=${date}`);
  const providers = useMemo(() => data?.providers ?? [], [data]);
  const cities = useMemo(() => Array.from(new Set(providers.map((p) => p.city))).sort(), [providers]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = providers.filter((p) => {
      const okType = type === "all" || p.type === type;
      const okCity = city === "all" || p.city === city;
      const okQ = !query || [p.name, p.city, p.district, p.address, p.typeLabel, ...p.packages.map((k) => k.name)].some((v) => v.toLowerCase().includes(query));
      const okVerified = !adv.includes("verified") || p.verified;
      const okAvail = !adv.includes("available") || p.openSlots > 0;
      const okOff = !adv.includes("offpeak") || p.slots.some((s) => s.status === "open" && s.offPeak);
      return okType && okCity && okQ && okVerified && okAvail && okOff;
    });
    return list.sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "price-asc") return a.minPrice - b.minPrice;
      if (sort === "slots-desc") return b.openSlots - a.openSlots;
      return Number(b.verified) - Number(a.verified) || b.rating - a.rating;
    });
  }, [providers, type, city, q, adv, sort]);

  const setTypeAndUrl = (t: string) => {
    setType(t);
    router.replace(t === "all" ? "/marketplace" : `/marketplace?type=${t}`, { scroll: false });
  };
  const activePin = filtered.find((p) => p.id === pin) ?? filtered[0];

  return (
    <div className="container page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">Marketplace &amp; Conformité</span>
          <h1>Centres automobiles vérifiés au Maroc</h1>
          <p>Comparez les disponibilités en direct, les forfaits à prix ferme et les dossiers légaux RC, ICE &amp; NARSA.</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowMap((m) => !m)}>
            <Icon name="map" /> <span>{showMap ? "Masquer la carte" : "Afficher la carte"}</span>
          </button>
          <Link href="/reserver" className="btn btn-primary btn-sm">
            <Icon name="calendar-plus" /> Réserver directement
          </Link>
        </div>
      </div>

      <div className="surface marketplace-toolbar">
        <div className="marketplace-top-row">
          <div className="input-icon-wrap">
            <Icon name="search" />
            <input type="search" className="input-field" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher un centre, quartier, prestation (ex: Guéliz, Vidange)..." />
          </div>
          <select className="select-input" aria-label="Filtrer par ville" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">Toutes les villes</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="select-input" aria-label="Trier les prestataires" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recommended">Tri : Recommandés</option>
            <option value="rating">Tri : Mieux notés</option>
            <option value="price-asc">Tri : Prix croissant</option>
            <option value="slots-desc">Tri : Plus de créneaux</option>
          </select>
          <span className="badge badge-navy tabular-nums">{filtered.length} centre{filtered.length > 1 ? "s" : ""}</span>
        </div>
        <div className="marketplace-bottom-row">
          <div className="chip-group">
            {TYPES.map((t) => (
              <button key={t.id} type="button" className={`chip ${type === t.id ? "active" : ""}`} onClick={() => setTypeAndUrl(t.id)}>{t.label}</button>
            ))}
          </div>
          <div className="chip-group">
            {ADV.map((a) => (
              <button key={a.id} type="button" className={`chip ${adv.includes(a.id) ? "active" : ""}`}
                onClick={() => setAdv((cur) => (cur.includes(a.id) ? cur.filter((x) => x !== a.id) : [...cur, a.id]))}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ paddingTop: 10 }}>
          <DayPicker value={date} onChange={setDate} />
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && !data ? (
        <Loading />
      ) : (
        <div className={`providers-layout ${showMap ? "with-map" : ""}`}>
          <div className="providers-grid">
            {filtered.length === 0 ? (
              <div className="surface surface-pad" style={{ gridColumn: "1/-1", textAlign: "center" }}>
                <p style={{ fontWeight: 600, color: "var(--navy-900)" }}>Aucun prestataire ne correspond à vos critères.</p>
                <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>Essayez d’élargir la ville ou de réinitialiser les filtres avancés.</p>
              </div>
            ) : (
              filtered.map((p) => <ProviderCard key={p.id} p={p} highlighted={showMap && activePin?.id === p.id} />)
            )}
          </div>

          {showMap && (
            <aside className="surface map-panel">
              <div className="panel-head" style={{ marginBottom: 12 }}>
                <div>
                  <h3>Carte réseau Maroc</h3>
                  <p>Cliquez sur un marqueur pour inspecter le centre</p>
                </div>
                <span className="badge badge-navy">{filtered.length} points</span>
              </div>
              <div className="map-canvas">
                <div className="map-grid-lines" />
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.25, pointerEvents: "none" }}>
                  <path d="M 55 10 C 66 15, 74 28, 70 42 C 66 56, 48 64, 34 80 C 28 70, 26 52, 38 35 C 45 24, 48 14, 55 10 Z" fill="#17283A" />
                </svg>
                {filtered.map((p) => (
                  <button key={p.id} type="button" className={`map-pin ${activePin?.id === p.id ? "active" : ""}`}
                    style={{ left: `${p.coords.x}%`, top: `${p.coords.y}%` }} onClick={() => setPin(p.id)}>
                    <span>{p.city}</span>
                    <strong className="tabular-nums">{p.minPrice} DH</strong>
                  </button>
                ))}
              </div>
              {activePin && (
                <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "var(--bg-subtle)", border: "1px solid var(--border-hairline)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--navy-900)" }}>{activePin.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{activePin.address} · ★ {activePin.rating}</div>
                  </div>
                  <Link href={`/prestataires/${activePin.id}`} className="btn btn-primary btn-sm">Voir</Link>
                </div>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
