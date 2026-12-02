"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useApp, type AuthMode, type AuthRole } from "./AppProvider";
import { Icon } from "./Icon";
import { api } from "@/lib/client";
import { DEMO_ACCOUNTS, DEMO_MODE, demoLogin } from "@/lib/demo";

const ROLE_KEY = { client: "CLIENT", provider: "PROVIDER", admin: "ADMIN" } as const;
const ROLE_LABEL = { client: "Client", provider: "Prestataire B2B", admin: "Administration" } as const;

export function AuthModal() {
  const { auth, closeAuth, openAuth, refreshUser, toast } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ouverture automatique après redirection du proxy (?login=client&next=/espace-client)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const role = sp.get("login") as AuthRole | null;
    if (role && role in ROLE_KEY) {
      openAuth(role, "login", { next: sp.get("next") || undefined });
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [openAuth]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- réinitialise l'erreur à chaque ouverture / changement d'onglet
    setError(null);
  }, [auth?.role, auth?.mode]);

  if (!auth) return null;
  const role = auth.role;
  const mode: AuthMode = role === "admin" ? "login" : auth.mode;

  const setRole = (r: AuthRole) => openAuth(r, auth.mode, { next: auth.next, onSuccess: auth.onSuccess });
  const setMode = (m: AuthMode) => openAuth(auth.role, m, { next: auth.next, onSuccess: auth.onSuccess });

  async function finish(redirect: string, welcome: string) {
    await refreshUser();
    const { onSuccess, next } = auth!;
    closeAuth();
    toast(welcome);
    if (onSuccess) {
      onSuccess();
      router.refresh();
    } else {
      router.push(next || redirect);
      router.refresh();
    }
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    run(async () => {
      if (mode === "login") {
        const res = await api<{ redirect: string; name: string }>("/api/auth/login", {
          method: "POST",
          body: { identifier: f.identifier, password: f.password, role: ROLE_KEY[role] },
        });
        await finish(res.redirect, `Bienvenue ${res.name} !`);
      } else if (role === "client") {
        const res = await api<{ redirect: string; name: string }>("/api/auth/register", {
          method: "POST",
          body: { kind: "client", ...f },
        });
        await finish(res.redirect, `Profil client créé pour ${res.name} !`);
      } else {
        const res = await api<{ redirect: string }>("/api/auth/register", {
          method: "POST",
          body: { kind: "provider", ...f },
        });
        await finish(res.redirect, `Établissement ${f.establishment} créé ! En attente de validation Admin.`);
      }
    });
  }

  function quick(r: AuthRole) {
    run(async () => {
      const redirect = await demoLogin(r);
      await finish(redirect, `Connecté en tant que ${DEMO_ACCOUNTS[r].label}`);
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeAuth()}>
      <div className="modal-card modal-auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <aside className="auth-banner">
          <div className="auth-banner-bg" style={{ backgroundImage: "url('/assets/login-banner.jpg')" }} />
          <div className="auth-banner-overlay" />
          <div className="auth-banner-content">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="brand-mark">N</span>
              <div>
                <div style={{ fontWeight: 800, letterSpacing: "0.08em", color: "var(--gold-400)" }}>NHANIK</div>
                <div style={{ fontSize: 11.5, color: "#CBD5E1" }}>Auto Services · Maroc</div>
              </div>
            </div>
            <div>
              <span className="eyebrow eyebrow-light">Plateforme SaaS Tri-Espace</span>
              <h2 style={{ fontSize: "1.45rem", fontWeight: 700, lineHeight: 1.25, marginTop: 8 }}>Votre écosystème automobile centralisé et vérifié.</h2>
              <p style={{ fontSize: 13.5, color: "#CBD5E1", marginTop: 10, lineHeight: 1.55 }}>
                Accédez à votre espace Conducteur, Gérant B2B ou Administration plateforme.
              </p>
            </div>
            <ul className="auth-banner-points">
              <li>Créneaux garantis sans attente</li>
              <li>Tarifs transparents annoncés d’avance</li>
              <li>Prestataires contrôlés RC, ICE &amp; NARSA</li>
            </ul>
          </div>
        </aside>

        <div className="auth-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingBottom: 12, borderBottom: "1px solid var(--border-hairline)" }}>
            <div>
              <span className="eyebrow">Authentification</span>
              <h3 id="auth-modal-title" style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--navy-900)", marginTop: 2 }}>
                {mode === "login" ? "Connexion" : "Création de profil"}
              </h3>
            </div>
            <button type="button" className="modal-close" aria-label="Fermer" onClick={closeAuth}>
              <Icon name="x" size={16} />
            </button>
          </div>

          <div className="segmented-tabs">
            {(["client", "provider", "admin"] as const).map((r) => (
              <button key={r} type="button" className={`seg-btn ${role === r ? "active" : ""}`} onClick={() => setRole(r)}>
                {r === "client" ? "Client" : r === "provider" ? "Prestataire B2B" : "Admin"}
              </button>
            ))}
          </div>

          {role !== "admin" && (
            <div className="mode-switch">
              <button type="button" className={`mode-btn ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>
                Se connecter
              </button>
              <button type="button" className={`mode-btn ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>
                Créer un profil
              </button>
            </div>
          )}

          {DEMO_MODE && (
            <div className="demo-bar">
              <span>Accès démo :</span>
              <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => quick("client")}>Karim (Client)</button>
              <button type="button" className="btn btn-gold btn-sm" disabled={busy} onClick={() => quick("provider")}>Auto Clean Atlas (Pro)</button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => quick("admin")}>Admin NHANIK</button>
            </div>
          )}

          <form className="form-stack" onSubmit={onSubmit} key={`${role}-${mode}`}>
            {mode === "login" ? (
              <>
                <div className="form-row-2">
                  <div>
                    <label className="field-label">Téléphone ou Email *</label>
                    <input name="identifier" type="text" className="input-field" required autoComplete="username"
                      placeholder={role === "admin" ? "admin@nhanik.ma" : role === "provider" ? "direction@autocleanatlas.ma" : "06 61 48 20 19"} />
                  </div>
                  <div>
                    <label className="field-label">Mot de passe *</label>
                    <input name="password" type="password" className="input-field" required autoComplete="current-password" />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary full-w" disabled={busy}>
                  {busy ? "Connexion…" : `Se connecter à l’espace ${ROLE_LABEL[role]}`}
                </button>
              </>
            ) : role === "client" ? (
              <>
                <div className="form-row-2">
                  <div><label className="field-label">Nom complet *</label><input name="name" className="input-field" required placeholder="Ex : Salma El Idrissi" /></div>
                  <div><label className="field-label">Téléphone WhatsApp *</label><input name="phone" type="tel" className="input-field" required placeholder="06 70 11 22 33" /></div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Email</label><input name="email" type="email" className="input-field" placeholder="vous@mail.ma" /></div>
                  <div><label className="field-label">Mot de passe * (8 caractères min.)</label><input name="password" type="password" className="input-field" required minLength={8} autoComplete="new-password" /></div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Ville *</label><input name="city" className="input-field" required defaultValue="Marrakech" /></div>
                  <div><label className="field-label">Modèle Véhicule *</label><input name="vehicleBrand" className="input-field" required placeholder="Ex : Renault Clio 5" /></div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Immatriculation</label><input name="plate" className="input-field" placeholder="Ex : 12450 | ب | 26" /></div>
                  <div><label className="field-label">Kilométrage</label><input name="km" className="input-field" placeholder="Ex : 42 000 km" /></div>
                </div>
                <button type="submit" className="btn btn-gold full-w" disabled={busy}>{busy ? "Création…" : "Créer mon profil Client"}</button>
              </>
            ) : (
              <>
                <div className="form-row-2">
                  <div><label className="field-label">Nom de l’établissement *</label><input name="establishment" className="input-field" required placeholder="Ex : Atlas Wash Express" /></div>
                  <div>
                    <label className="field-label">Métier *</label>
                    <select name="typeId" className="select-input" defaultValue="lavage">
                      <option value="lavage">Station de Lavage</option>
                      <option value="garage">Garage Mécanique &amp; Vidange</option>
                      <option value="visite">Centre Visite Technique</option>
                      <option value="plaques">Atelier Plaques</option>
                    </select>
                  </div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Ville *</label><input name="city" className="input-field" required defaultValue="Marrakech" /></div>
                  <div><label className="field-label">Adresse exacte *</label><input name="address" className="input-field" required placeholder="Av. Allal El Fassi..." /></div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Numéro RC *</label><input name="rc" className="input-field" required placeholder="RC 109482 · Marrakech" /></div>
                  <div><label className="field-label">Identifiant ICE * (15 chiffres)</label><input name="ice" className="input-field" required pattern="\d{15}" placeholder="003291847000012" /></div>
                </div>
                <div className="form-row-2">
                  <div><label className="field-label">Patente / Agrément NARSA</label><input name="patente" className="input-field" placeholder="N° Patente ou Agrément" /></div>
                  <div><label className="field-label">Nom du gérant *</label><input name="managerName" className="input-field" required placeholder="Ex : Hassan El Fassi" /></div>
                </div>
                <div className="form-row-3">
                  <div><label className="field-label">Téléphone *</label><input name="phone" type="tel" className="input-field" required placeholder="06 64 11 90 32" /></div>
                  <div><label className="field-label">Email *</label><input name="email" type="email" className="input-field" required placeholder="direction@..." /></div>
                  <div><label className="field-label">Mot de passe *</label><input name="password" type="password" className="input-field" required minLength={8} autoComplete="new-password" /></div>
                </div>
                <button type="submit" className="btn btn-primary full-w" disabled={busy}>{busy ? "Inscription…" : "Inscrire mon établissement B2B"}</button>
              </>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
