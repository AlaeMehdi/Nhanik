"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon, type IconName } from "./Icon";

export type NavItem = { id: string; label: string; icon: IconName; badge?: number; group?: string };

/** Onglet courant synchronisé avec ?tab= dans l'URL. */
export function useTab(defaultTab: string, allowed: string[]): [string, (t: string) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get("tab");
  const tab = raw && allowed.includes(raw) ? raw : defaultTab;
  const setTab = (t: string) => router.replace(t === defaultTab ? pathname : `${pathname}?tab=${t}`, { scroll: false });
  return [tab, setTab];
}

/** Rafraîchit périodiquement les données (suivi « live »), uniquement quand l'onglet est visible. */
export function usePolling(fn: () => void, ms = 20000) {
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") fn();
    }, ms);
    return () => clearInterval(id);
  }, [fn, ms]);
}

export function WorkspaceShell({
  org,
  items,
  tab,
  onTab,
  footer,
  title,
  subtitle,
  topRight,
  children,
  orgStyle,
}: {
  org: { kicker: string; name: string; meta: string };
  items: NavItem[];
  tab: string;
  onTab: (t: string) => void;
  footer?: ReactNode;
  title: string;
  subtitle: ReactNode;
  topRight?: ReactNode;
  children: ReactNode;
  orgStyle?: { box?: CSSProperties; kicker?: CSSProperties; name?: CSSProperties; meta?: CSSProperties };
}) {
  const groups: string[] = [];
  items.forEach((i) => {
    const g = i.group ?? "";
    if (!groups.includes(g)) groups.push(g);
  });
  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="space-y-4">
          <div className="sidebar-org" style={orgStyle?.box}>
            <div className="sidebar-org-kicker" style={orgStyle?.kicker}>{org.kicker}</div>
            <div className="sidebar-org-name" style={orgStyle?.name}>{org.name}</div>
            <div className="sidebar-org-meta" style={orgStyle?.meta}>{org.meta}</div>
          </div>
          <nav className="sidebar-nav">
            {groups.map((g) => (
              <div key={g}>
                {g && <div className="sidebar-group-label">{g}</div>}
                {items.filter((i) => (i.group ?? "") === g).map((it) => (
                  <button key={it.id} type="button" className={`sidebar-link ${tab === it.id ? "active" : ""}`} onClick={() => onTab(it.id)}>
                    <span className="sidebar-link-main"><Icon name={it.icon} /> {it.label}</span>
                    {it.badge !== undefined && it.badge > 0 && <span className="sidebar-count tabular-nums">{it.badge}</span>}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>
        {footer && <div className="space-y-2">{footer}</div>}
      </aside>
      <div className="workspace-main">
        <div className="workspace-topbar">
          <div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {topRight}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Kpi({ label, icon, value, foot }: { label: string; icon: IconName; value: ReactNode; foot: ReactNode }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-head"><span>{label}</span><Icon name={icon} /></div>
      <div className="kpi-card-val tabular-nums">{value}</div>
      <div className="kpi-card-foot">{foot}</div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="toggle-row">
      <div>
        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{label}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{hint}</div>
      </div>
      <label className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="switch-slider" />
      </label>
    </div>
  );
}
