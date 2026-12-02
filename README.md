# NHANIK — Marketplace & SaaS services automobiles (Maroc)

Application full-stack issue du prototype HTML (`../nhanik-saas-prototype`) :
**Next.js 16 (App Router, TypeScript)** pour le front et l’API, **Prisma 7 + PostgreSQL** pour les données.

## Démarrage

Prérequis : Node.js ≥ 20, Docker Desktop lancé.

```bash
npm install            # installe et génère le client Prisma
npm run db:up          # démarre PostgreSQL (port 5433) via docker compose
npx prisma migrate deploy
npm run db:seed        # données de démonstration
npm run dev            # http://localhost:3000
```

> Sous PowerShell, si `npm` est bloqué par la politique d’exécution, utilisez `npm.cmd` (ex. `npm.cmd run dev`).

Copiez `.env.example` en `.env` sur une nouvelle machine et remplacez `AUTH_SECRET` par une longue chaîne aléatoire.

### Comptes de démonstration (mot de passe : `nhanik2026`)

| Espace | Identifiant |
| --- | --- |
| Client | `06 61 48 20 19` (Karim Bennani) |
| Prestataire | `direction@autocleanatlas.ma` (Auto Clean Atlas) |
| Admin | `admin@nhanik.ma` |

Les boutons « Accès démo » de la fenêtre de connexion et le sélecteur Client / Pro B2B / Admin de la barre de navigation
utilisent ces comptes. Mettre `NEXT_PUBLIC_DEMO_MODE=false` pour les masquer en production.

`npm run db:reset` remet la base à zéro (migrations + seed).

## Fonctionnalités

- **Public** : accueil (scène 3D interactive, simulateur de réservation), marketplace (filtres métier/ville/recherche/tri, heures creuses, carte), fiche prestataire (forfaits, créneaux par jour, avis vérifiés, dossier légal), réservation, contact. Bascule FR / Darija (RTL).
- **Réservation** : créneaux réels sur 30 jours glissants, générés à partir du « modèle de journée » de chaque établissement ; capacité par créneau = nombre de postes ; verrou SQL (`SELECT … FOR UPDATE`) contre la sur-réservation ; remise heure creuse appliquée côté serveur ; réservation invité avec création de compte à la volée (paramétrable par l’admin).
- **Espace Client** : suivi en direct (rafraîchissement automatique) Confirmé → Réceptionné → En cours → Prêt → Terminé, annulation, avis vérifié unique (met à jour la note du prestataire), factures + export CSV, profil, mot de passe, véhicules.
- **Console Prestataire** : KPI et graphiques calculés sur les vraies réservations, file active et changement de statut, répertoire clients, forfaits (CRUD, pause), calendrier par jour (ouvrir/fermer, ajout de créneaux, modèle de journée), analytique, fiche légale, paramètres.
- **Console Admin** : GMV et commissions par catégorie, vérification RC/ICE (approbation / suspension), clients (suspension = plus de connexion), monitoring des réservations filtré côté serveur + CSV, commissions et activation des catégories, messages du formulaire de contact, paramètres plateforme.

## Architecture

```
prisma/schema.prisma     Modèle de données (User, Vehicle, Category, Provider, Package, Slot, Booking, Activity, …)
prisma/seed.ts           Données du prototype + 6 mois d’historique généré
src/proxy.ts             Redirection vers la connexion pour /espace-client, /espace-pro, /admin
src/lib/                 Serveur : db, auth (JWT en cookie httpOnly + bcrypt), validation (zod), domaine (créneaux, réservations)
src/app/api/**/route.ts  API REST (auth, providers, bookings, me, pro, admin, contact, meta)
src/app/**/page.tsx      Pages ; composants client dans les fichiers *Dashboard / *Tabs
src/app/globals.css      Styles repris du prototype
```

Toutes les règles d’accès sont vérifiées dans l’API (rôle + compte actif en base) ; le proxy ne fait qu’une redirection d’ergonomie.
Les heures sont gérées dans le fuseau `Africa/Casablanca`.

## Points prévus pour la suite

- Notifications WhatsApp / SMS réelles (les réglages existent, l’envoi n’est pas branché).
- Dépôt des justificatifs RC/ICE (stockage de fichiers).
- Mot de passe oublié / OTP.
