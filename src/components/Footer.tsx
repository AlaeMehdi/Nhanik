"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp, type AuthRole } from "./AppProvider";
import { HOME_BY_ROLE } from "@/lib/client";

export function Footer() {
  const { user, openAuth } = useApp();
  const router = useRouter();
  const target = { client: "CLIENT", provider: "PROVIDER", admin: "ADMIN" } as const;

  const goSpace = (role: AuthRole) => {
    const r = target[role];
    if (user?.role === r) router.push(HOME_BY_ROLE[r]);
    else openAuth(role, "login", { next: HOME_BY_ROLE[r] });
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <span className="brand-mark" style={{ borderColor: "rgba(215,169,52,0.5)" }}>N</span>
              <strong style={{ color: "#fff", fontSize: 16, letterSpacing: "0.08em" }}>NHANIK · نهنيك</strong>
            </div>
            <p style={{ fontSize: 13.5, color: "#94A3B8", lineHeight: 1.6, maxWidth: 340 }}>
              Plateforme SaaS et marketplace d’intermédiation automobile au Maroc : créneaux garantis, prix transparents et prestataires vérifiés RC &amp; ICE.
            </p>
          </div>

          <div className="footer-col">
            <h4>Plateforme</h4>
            <ul>
              <li><Link href="/">Accueil</Link></li>
              <li><Link href="/marketplace">Marketplace Prestataires</Link></li>
              <li><Link href="/reserver">Réserver un créneau</Link></li>
              <li><Link href="/contact">Support &amp; Contact</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Espaces SaaS</h4>
            <ul>
              <li><button type="button" onClick={() => goSpace("client")}>Dashboard Client</button></li>
              <li><button type="button" onClick={() => goSpace("provider")}>Dashboard Prestataire B2B</button></li>
              <li><button type="button" onClick={() => goSpace("admin")}>Console Administration</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Villes pilotes</h4>
            <ul>
              <li><span>Marrakech (Guéliz, Al Massar)</span></li>
              <li><span>Casablanca (Aïn Sebaâ)</span></li>
              <li><span>Rabat (Agdal)</span></li>
              <li><span>Tanger &amp; Fès (En cours)</span></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} NHANIK Maroc · Tous droits réservés.</span>
          <span style={{ color: "var(--gold-400)", fontWeight: 600, fontSize: 12.5 }}>Paiement sur place · 0 DH de frais cachés</span>
        </div>
      </div>
    </footer>
  );
}
