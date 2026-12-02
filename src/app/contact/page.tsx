import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "Contact & Support · NHANIK" };

export default function Page() {
  return (
    <div className="container page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">Support &amp; Partenariats Terrain</span>
          <h1>Contactez l’équipe NHANIK</h1>
          <p>Réponse sous 2h · Pôle pilote Marrakech, Casablanca &amp; Rabat.</p>
        </div>
        <span className="badge badge-navy"><Icon name="headphones" /> Support 7j/7 · 08h00 – 20h00</span>
      </div>

      <div className="contact-grid">
        <ContactForm />
        <div className="space-y-4">
          <div className="surface surface-pad space-y-3">
            <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Coordonnées directes</h3>
            <div className="info-line"><Icon name="map-pin" /><div><strong>Pôle Pilote :</strong> Bd Mohammed V, Guéliz — Marrakech</div></div>
            <div className="info-line"><Icon name="building-2" /><div><strong>Antennes :</strong> Aïn Sebaâ — Casablanca · Agdal — Rabat</div></div>
            <div className="info-line"><Icon name="phone" /><div><strong>WhatsApp Support :</strong> +212 6 00 45 20 26 (7j/7 · 8h–20h)</div></div>
            <div className="info-line"><Icon name="mail" /><div><strong>Email :</strong> equipe@nhanik.ma</div></div>
            <a className="btn btn-secondary full-w" style={{ marginTop: 8 }} href="https://wa.me/212600452026" target="_blank" rel="noopener noreferrer">
              <Icon name="message-circle" /> Écrire au support sur WhatsApp
            </a>
          </div>
          <div className="surface surface-pad space-y-3">
            <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>Engagements SLA</h3>
            <p style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
              Tout signalement de dépassement d’attente (&gt; 10 min) ou de non-respect d’un forfait affiché est traité sous 2h par notre équipe terrain.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
