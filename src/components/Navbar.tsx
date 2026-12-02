"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useApp, type AuthRole } from "./AppProvider";
import { Icon } from "./Icon";
import { api, HOME_BY_ROLE } from "@/lib/client";
import { DEMO_MODE, demoLogin } from "@/lib/demo";

const LINKS = [
  { href: "/", key: "navHome" },
  { href: "/marketplace", key: "navProviders" },
  { href: "/reserver", key: "navBook" },
  { href: "/contact", key: "navContact" },
] as const;

export function Navbar() {
  const { user, setUser, t, toggleLang, openAuth, toast, refreshUser } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const wsActive = (prefix: string) => pathname.startsWith(prefix);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    toast("Session fermée.");
    router.push("/");
    router.refresh();
  }

  async function switchTo(role: AuthRole) {
    setOpen(false);
    const target = { client: "CLIENT", provider: "PROVIDER", admin: "ADMIN" } as const;
    if (user?.role === target[role]) return router.push(HOME_BY_ROLE[user.role]);
    if (!DEMO_MODE) return openAuth(role, "login");
    try {
      const redirect = await demoLogin(role);
      await refreshUser();
      router.push(redirect);
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
    }
  }

  const authArea = !user ? (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openAuth("client", "login")}>
        Connexion
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuth("client", "register")}>
        Créer un profil
      </button>
    </>
  ) : (
    <>
      <Link href={HOME_BY_ROLE[user.role]} className="btn btn-gold btn-sm" onClick={() => setOpen(false)}>
        <Icon name={user.role === "ADMIN" ? "shield" : user.role === "PROVIDER" ? "wrench" : "user"} /> {user.name.split(" ")[0]}
      </Link>
      <button type="button" className="btn btn-ghost btn-sm" title="Déconnexion" onClick={logout}>
        <Icon name="log-out" />
      </button>
    </>
  );

  return (
    <header className="navbar" id="navbar">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">N</span>
          <span className="brand-text">
            <span className="brand-name">NHANIK</span>
            <span className="brand-tag">{t("brandTag")}</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navigation principale">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={`nav-link ${isActive(l.href) ? "active" : ""}`}>
              {t(l.key)}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <div className="workspace-switcher" aria-label="Changer d'espace">
            <button type="button" className={`ws-btn ${wsActive("/espace-client") ? "active" : ""}`} title="Espace Client" onClick={() => switchTo("client")}>
              Client
            </button>
            <button type="button" className={`ws-btn ${wsActive("/espace-pro") ? "active" : ""}`} title="Console Prestataire B2B" onClick={() => switchTo("provider")}>
              Pro B2B
            </button>
            <button type="button" className={`ws-btn ${wsActive("/admin") ? "active" : ""}`} title="Console Admin" onClick={() => switchTo("admin")}>
              Admin
            </button>
          </div>

          <button type="button" className="btn-lang" title="Français / الدارجة" onClick={toggleLang}>
            <Icon name="globe" size={14} />
            <span>{t("langBtn")}</span>
          </button>

          <div className="nav-auth-area">{authArea}</div>

          <button type="button" className="hamburger" aria-label="Ouvrir le menu" onClick={() => setOpen((o) => !o)}>
            <Icon name="menu" size={18} />
          </button>
        </div>
      </div>

      <div className={`mobile-menu ${open ? "open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`mobile-link ${isActive(l.href) ? "active" : ""}`} onClick={() => setOpen(false)}>
            {t(l.key)}
          </Link>
        ))}
        <div style={{ display: "flex", gap: 6, padding: "6px 0", borderTop: "1px solid var(--border-hairline)", marginTop: 4 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => switchTo("client")}>Client</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => switchTo("provider")}>Pro B2B</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => switchTo("admin")}>Admin</button>
        </div>
        <div className="mobile-auth-area">
          <div style={{ display: "flex", gap: 8, paddingTop: 8 }}>{authArea}</div>
        </div>
      </div>
    </header>
  );
}
