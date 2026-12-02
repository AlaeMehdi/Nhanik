"use client";

import { useRouter } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

export function LegalModal() {
  const { legal: p, closeLegal } = useApp();
  const router = useRouter();
  if (!p) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeLegal()}>
      <div className="modal-card" role="dialog" aria-modal="true">
        <div className="modal-header modal-header-navy">
          <div>
            <span className="eyebrow eyebrow-light">Dossier légal &amp; certificats vérifiés</span>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: 2 }}>{p.name} · Fiche Légale &amp; Certificats</h3>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={closeLegal}>
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="modal-body">
          <div className="cert-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              <strong style={{ fontSize: 14.5, color: "var(--navy-900)" }}>
                {p.verified ? "Identité Juridique Vérifiée" : "Identité Juridique Déclarée"}
              </strong>
              <span className={`badge ${p.verified ? "badge-success" : "badge-amber"}`}>
                {p.verified ? `Inspecté le ${p.legal.inspectedAt}` : "Audit en attente"}
              </span>
            </div>
            <div className="form-row-2" style={{ fontSize: 13 }}>
              <div><span style={{ color: "var(--text-muted)", display: "block", fontSize: 11.5 }}>Registre de Commerce</span><strong>{p.legal.rc}</strong></div>
              <div><span style={{ color: "var(--text-muted)", display: "block", fontSize: 11.5 }}>Identifiant Commun (ICE)</span><strong className="tabular-nums">{p.legal.ice}</strong></div>
              <div><span style={{ color: "var(--text-muted)", display: "block", fontSize: 11.5 }}>Patente / Taxe Pro</span><strong className="tabular-nums">{p.legal.patente || "—"}</strong></div>
              <div><span style={{ color: "var(--text-muted)", display: "block", fontSize: 11.5 }}>Assurance &amp; Agrément</span><strong>{p.legal.insurance || "—"}</strong></div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy-900)" }}>Certificats &amp; Attestations déposés ({p.legal.certs.length})</h4>
            {p.legal.certs.map((c) => (
              <div key={c.ref + c.title} className="detail-row-card">
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.title}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Référence document : <code>{c.ref}</code></div>
                </div>
                <span className={`badge ${c.status === "En attente" ? "badge-amber" : "badge-success"}`}>{c.status}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={closeLegal}>Fermer</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                closeLegal();
                router.push(`/reserver?provider=${p.id}`);
              }}
            >
              Réserver chez {p.name}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
