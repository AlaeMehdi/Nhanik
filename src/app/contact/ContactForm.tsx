"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/client";

export function ContactForm() {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = Object.fromEntries(new FormData(formEl)) as Record<string, string>;
    setBusy(true);
    setError(null);
    try {
      await api("/api/contact", { method: "POST", body: f });
      toast(`📩 Merci ${f.name} ! Votre message a été transmis à l’équipe NHANIK.`);
      formEl.reset();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="surface surface-pad form-stack" onSubmit={onSubmit}>
      <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--navy-900)" }}>Envoyer un message ou signaler un écart</h3>
      <div className="form-row-2">
        <div><label className="field-label">Nom complet *</label><input name="name" required placeholder="Ex : Anas Haddou" className="input-field" /></div>
        <div><label className="field-label">Téléphone / WhatsApp *</label><input name="phone" type="tel" required placeholder="06 61 00 00 00" className="input-field" /></div>
      </div>
      <div className="form-row-2">
        <div><label className="field-label">Email</label><input name="email" type="email" placeholder="contact@nhanik.ma" className="input-field" /></div>
        <div>
          <label className="field-label">Objet *</label>
          <select name="subject" className="select-input" defaultValue="partenariat">
            <option value="partenariat">Devenir station / garage partenaire</option>
            <option value="support">Aide sur une réservation en cours</option>
            <option value="reclamation">Réclamation créneau ou prix non respecté</option>
            <option value="academique">Partenariat / Évaluation</option>
          </select>
        </div>
      </div>
      <div>
        <label className="field-label">Message *</label>
        <textarea name="message" rows={4} required minLength={10} placeholder="Décrivez votre demande, votre ville ou votre établissement..." className="input-field" />
      </div>
      {error && <p className="form-error">{error}</p>}
      <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>
        <Icon name="send" /> {busy ? "Envoi…" : "Envoyer le message"}
      </button>
    </form>
  );
}
