import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { DualCta, FeaturedProviders, HeroBadge, HeroCtas, HeroStage, InteractivePreview, StatsGrid } from "@/components/landing/LandingClient";

const SERVICES: { type: string; img: string; tag: string; tagCls: string; icon: IconName; title: string; text: string; price: string; duration: string; cta: string }[] = [
  { type: "lavage", img: "/assets/svc-lavage.jpg", tag: "Pilote Actif · Phase 1", tagCls: "badge-success", icon: "droplets", title: "Lavage Automobile", text: "43,6 % de la demande. Forfaits Express, Complet et VIP avec remises heures creuses jusqu’à -15 %.", price: "Dès 40 DH", duration: "20 – 55 min", cta: "Explorer les stations" },
  { type: "garage", img: "/assets/svc-garage.jpg", tag: "Phase 2 · Forfaits", tagCls: "badge-gold", icon: "wrench", title: "Entretien & Vidange", text: "36,9 % des usages. Packs vidange, filtres, diagnostic OBD2 et freinage à prix ferme validé.", price: "Dès 180 DH", duration: "30 – 50 min", cta: "Voir les garages" },
  { type: "visite", img: "/assets/svc-visite.jpg", tag: "Phase 3 · NARSA", tagCls: "badge-navy", icon: "clipboard-check", title: "Visite Technique", text: "Centres agréés NARSA, tarifs réglementés affichés et prise de rendez-vous sans file d’attente.", price: "Tarif 360 DH", duration: "25 min", cta: "Voir centres agréés" },
  { type: "plaques", img: "/assets/svc-plaques.jpg", tag: "Phase 3 · Express", tagCls: "badge-neutral", icon: "credit-card", title: "Plaques & Pose", text: "Préparation préalable de votre jeu de plaques aluminium ou plexiglas homologué et pose rapide.", price: "Dès 140 DH", duration: "15 min", cta: "Voir les ateliers" },
];

const STEPS: { idx: string; icon: IconName; title: string; text: React.ReactNode }[] = [
  { idx: "01 · COMPARER", icon: "search", title: "Choisir un centre vérifié", text: "Filtrez par ville et service, consultez les prix fermes et inspectez les justificatifs RC, ICE et agréments NARSA." },
  { idx: "02 · BLOQUER", icon: "calendar-clock", title: "Réserver un créneau réel", text: "Sélectionnez une heure disponible en direct (avec remise heure creuse) pour bloquer votre piste ou pont." },
  { idx: "03 · SUIVRE", icon: "activity", title: "Suivi live du traitement", text: <>Visualisez l’avancement exact depuis votre espace : <em>Confirmé → Réceptionné → En cours → Véhicule prêt</em>.</> },
  { idx: "04 · ÉVALUER", icon: "star", title: "Avis vérifiés H+2", text: "Seuls les conducteurs réellement servis notent le respect du créneau et du prix annoncé après clôture." },
];

const TESTIMONIALS = [
  { quote: "« Avant, j’allais au lavage le samedi matin et j’attendais parfois 50 minutes pour rien. Avec NHANIK, je bloque mon créneau à 10h30 en heure creuse à -15 % et je passe directement sur la piste. »", name: "Karim Bennani", role: "Conducteur · Dacia Duster · Marrakech", badge: "Avis vérifié", cls: "badge-success" },
  { quote: "« Le module heures creuses nous permet de remplir nos créneaux de 9h30 et 17h30 au lieu d’avoir des files ingérables entre 12h et 15h. Les clients arrivent informés du tarif exact. »", name: "Hassan El Fassi", role: "Gérant · Auto Clean Atlas · Guéliz", badge: "Partenaire B2B", cls: "badge-gold" },
  { quote: "« En mécanique, 7 clients sur 10 hésitent par peur des prix flous. Publier nos forfaits vidange et diagnostic avec notre RC et assurance atelier rassure immédiatement les nouveaux automobilistes. »", name: "Direction Atelier", role: "Garage Moderne Aïn Sebaâ · Casablanca", badge: "Label Forfait", cls: "badge-navy" },
];

const FAQ = [
  { q: "Comment NHANIK vérifie-t-il les prestataires ?", a: "Chaque partenaire fournit son Registre de Commerce (RC), son ICE, sa patente (et son agrément NARSA pour les visites techniques), suivis d’une inspection terrain avant activation du badge Vérifié." },
  { q: "Le prix affiché est-il vraiment garanti sur place ?", a: "Oui pour tous les forfaits standardisés (lavage, vidange pack, diagnostic, plaques, visite technique). Tout supplément éventuel nécessite un accord écrit préalable du conducteur." },
  { q: "Dois-je payer en ligne pour bloquer un créneau ?", a: "Non durant le déploiement pilote : la réservation est gratuite et le règlement s’effectue sur place après la prestation au tarif garanti." },
  { q: "Comment fonctionne le tableau de bord Prestataire B2B ?", a: "Les gérants pilotent leur file active, ouvrent ou ferment leurs créneaux, appliquent des remises en heures creuses, gèrent leur catalogue et suivent leur chiffre d’affaires en temps réel." },
];

export default function Home() {
  return (
    <>
      <div className="hero">
        <div className="hero-media" aria-hidden="true">
          <video className="hero-bg-video" autoPlay muted loop playsInline poster="/assets/hero-auto.jpg">
            <source src="/assets/hero-auto.mp4" type="video/mp4" />
          </video>
          <div className="hero-scrim" />
        </div>
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <span className="live-dot" />
              <HeroBadge />
            </div>
            <h1 className="hero-title">
              Votre véhicule entretenu à <span className="accent">l’heure garantie</span> et au <span className="accent">prix annoncé</span>.
            </h1>
            <p className="hero-desc">
              NHANIK connecte les automobilistes marocains aux centres de lavage, garages, centres de visite technique et poseurs de plaques vérifiés. Zéro attente imprévisible, transparence tarifaire totale et suivi atelier en direct.
            </p>
            <HeroCtas />
            <div className="hero-trust-row">
              <span className="hero-trust-item"><Icon name="shield-check" /> <strong>100 %</strong> centres vérifiés RC &amp; ICE</span>
              <span className="hero-trust-item"><Icon name="clock" /> Attente max <strong>&lt; 10 min</strong></span>
              <span className="hero-trust-item"><Icon name="badge-check" /> <strong>385</strong> automobilistes enquêtés</span>
            </div>
          </div>
          <div className="hero-visual-col">
            <HeroStage />
            <div className="hero-metrics-strip">
              <div className="hero-mini-stat">
                <Icon name="timer" />
                <div><strong className="tabular-nums">&lt; 10 min d’attente</strong><small>vs 37,7 min sans rendez-vous</small></div>
              </div>
              <div className="hero-mini-stat">
                <Icon name="file-check-2" />
                <div><strong>RC, ICE &amp; NARSA</strong><small>Dossiers inspectés sur place</small></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="trust-strip">
        <div className="container trust-strip-grid">
          <span className="trust-strip-label">Couverture pilote &amp; standards</span>
          <div className="trust-logos">
            <span className="trust-logo-item"><Icon name="map-pin" /> Marrakech · Casablanca · Rabat</span>
            <span className="trust-logo-item"><Icon name="shield-check" /> Agréments NARSA &amp; RC vérifiés</span>
            <span className="trust-logo-item"><Icon name="receipt" /> Devis &amp; forfaits fermes TTC</span>
            <span className="trust-logo-item"><Icon name="message-square" /> Notifications WhatsApp temps réel</span>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Données terrain · Étude NHANIK 2026 (n = 385)</span>
            <h2>Pourquoi les automobilistes marocains perdent du temps et de la confiance</h2>
            <p>Nos indicateurs sont issus de 385 entretiens menés dans 6 agglomérations urbaines et d’observations directes en centres auto.</p>
          </div>
          <StatsGrid />
        </div>
      </section>

      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">4 métiers automobiles intégrés</span>
            <h2>Des forfaits standardisés pour chaque besoin du véhicule</h2>
            <p>Tarifs fixes affichés à l’avance, durée connue et créneaux en temps réel sur l’ensemble des pôles pilotes.</p>
          </div>
          <div className="services-grid">
            {SERVICES.map((s) => (
              <article key={s.type} className="service-card">
                <div className="service-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.img} alt={s.title} loading="lazy" />
                  <span className={`badge ${s.tagCls} service-media-tag`}>{s.tag}</span>
                </div>
                <div className="service-body">
                  <div>
                    <div className="service-title-row"><Icon name={s.icon} /> {s.title}</div>
                    <p>{s.text}</p>
                  </div>
                  <div>
                    <div className="service-meta-line">
                      <span><strong className="tabular-nums">{s.price}</strong></span>
                      <span>{s.duration}</span>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <Link href={`/marketplace?type=${s.type}`} className="btn-link">
                        {s.cta} <Icon name="arrow-right" size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Architecture synchronisée B2C / B2B</span>
            <h2>Comment NHANIK supprime l’incertitude en 4 étapes</h2>
            <p>Chaque action dans l’atelier prestataire met instantanément à jour le tableau de bord du conducteur.</p>
          </div>
          <div className="steps-grid">
            {STEPS.map((s) => (
              <div key={s.idx} className="step-item">
                <div className="step-top">
                  <span className="step-index">{s.idx}</span>
                  <span className="step-icon"><Icon name={s.icon} /></span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white">
        <div className="container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 32 }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Réseau vérifié sur site</span>
              <h2>Prestataires pilotes recommandés</h2>
              <p>Établissements audités physiquement avec affichage tarifaire ferme et suivi temps réel actif.</p>
            </div>
            <Link href="/marketplace" className="btn btn-secondary">
              Tout voir dans le Marketplace <Icon name="arrow-right" />
            </Link>
          </div>
          <FeaturedProviders />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Simulateur interactif</span>
            <h2>Testez l’expérience de réservation avant de vous déplacer</h2>
            <p>Choisissez un centre, une prestation et un créneau disponible ci-dessous pour prévisualiser votre ticket garanti.</p>
          </div>
          <InteractivePreview />
        </div>
      </section>

      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Retours pilotes &amp; terrain</span>
            <h2>Adopté par les conducteurs et gérants de centres auto</h2>
          </div>
          <div className="testimonials-grid">
            {TESTIMONIALS.map((t) => (
              <article key={t.name} className="testimonial-card">
                <p className="testimonial-quote">{t.quote}</p>
                <div className="testimonial-author">
                  <div><strong>{t.name}</strong><span>{t.role}</span></div>
                  <span className={`badge ${t.cls}`}>{t.badge}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container space-y-6">
          <div className="faq-grid">
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Questions fréquentes</span>
              <h2>Transparence totale sur le fonctionnement</h2>
              <p>Tout ce qu’il faut savoir sur la vérification des centres, les tarifs fermes et le paiement au Maroc.</p>
            </div>
            <div className="faq-list">
              {FAQ.map((f, i) => (
                <details key={f.q} className="faq-item" open={i === 0}>
                  <summary>{f.q} <Icon name="chevron-down" size={16} /></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <DualCta />
        </div>
      </section>
    </>
  );
}
