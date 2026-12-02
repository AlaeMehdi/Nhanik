/* NHANIK — données de démonstration (reprises du prototype HTML) + historique généré. */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type BookingStage, type Prisma } from "../src/generated/prisma/client";
import { addDays, localDate, zonedToUtc } from "../src/lib/time";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

/** Mot de passe commun à tous les comptes de démonstration. */
const DEMO_PASSWORD = "nhanik2026";

const categories = [
  { id: "lavage", name: "Lavage Automobile", providerLabel: "Station de Lavage", demandShare: "43,6 %", phase: "Phase 1 · Actif", commissionPct: 8, avgDuration: 30, regulatedPrice: false, sortOrder: 1 },
  { id: "garage", name: "Entretien & Vidange", providerLabel: "Garage Mécanique & Vidange", demandShare: "36,9 %", phase: "Phase 2 · Forfaits", commissionPct: 10, avgDuration: 45, regulatedPrice: false, sortOrder: 2 },
  { id: "visite", name: "Visite Technique", providerLabel: "Centre Visite Technique", demandShare: "16,4 %", phase: "Phase 3 · NARSA", commissionPct: 5, avgDuration: 25, regulatedPrice: true, sortOrder: 3 },
  { id: "plaques", name: "Plaques & Pose", providerLabel: "Atelier Plaques d'Immatriculation", demandShare: "3,1 %", phase: "Phase 3 · Express", commissionPct: 8, avgDuration: 15, regulatedPrice: false, sortOrder: 4 },
];

type SeedProvider = {
  id: string;
  owner: { name: string; email: string; phone: string };
  name: string;
  typeId: string;
  city: string;
  district: string;
  address: string;
  hours: string;
  equipment: string;
  capacity: number;
  waitGuaranteeMin: number;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  map: [number, number];
  autoConfirm: boolean;
  offPeak: boolean;
  bufferMin: number;
  legal: { rc: string; ice: string; patente: string; agrement: string; insurance: string; inspectedAt: string | null; certs: { title: string; ref: string; status: string }[] };
  packages: { name: string; duration: number; price: number; capacity: number }[];
  templates: { time: string; discount: number }[];
  closedTimes?: string[];
};

const providers: SeedProvider[] = [
  {
    id: "prov-atlas",
    owner: { name: "Hassan El Fassi", email: "direction@autocleanatlas.ma", phone: "0664119032" },
    name: "Auto Clean Atlas", typeId: "lavage", city: "Marrakech", district: "Guéliz",
    address: "Bd Mohammed V, Guéliz, Marrakech", hours: "08h00 – 20h00",
    equipment: "3 pistes haute pression · Osmoseur · Aspirateurs pro",
    capacity: 3, waitGuaranteeMin: 8, rating: 4.8, reviewsCount: 34, verified: true, map: [35, 66],
    autoConfirm: true, offPeak: true, bufferMin: 5,
    legal: {
      rc: "RC 94821 · Tribunal Commerce Marrakech", ice: "002847192000048", patente: "45210889",
      agrement: "Charte Qualité NHANIK #NQ-2026-014", insurance: "RC Pro AXA Maroc valide jusqu’au 31/12/2027", inspectedAt: "2026-11-09",
      certs: [
        { title: "Certificat Vérification Terrain NHANIK", ref: "NQ-2026-014", status: "Valide" },
        { title: "Attestation RC & ICE Vérifiés", ref: "ICE-002847192", status: "Conforme" },
        { title: "Engagement Prix Ferme & Créneau <10 min", ref: "CHARTE-V1", status: "Signé" },
      ],
    },
    packages: [
      { name: "Lavage Express Extérieur", duration: 20, price: 40, capacity: 3 },
      { name: "Lavage Complet Int./Ext.", duration: 35, price: 60, capacity: 3 },
      { name: "Soin VIP & Sellerie", duration: 55, price: 110, capacity: 2 },
    ],
    templates: [
      { time: "09:30", discount: 15 }, { time: "10:30", discount: 15 }, { time: "14:30", discount: 0 },
      { time: "15:15", discount: 0 }, { time: "16:00", discount: 0 }, { time: "17:30", discount: 10 },
    ],
  },
  {
    id: "prov-massar",
    owner: { name: "Rachid Amrani", email: "contact@almassarcarspa.ma", phone: "0661220044" },
    name: "Al Massar Car Spa", typeId: "lavage", city: "Marrakech", district: "Al Massar",
    address: "Route de Safi, Quartier Al Massar, Marrakech", hours: "08h30 – 19h30",
    equipment: "2 pistes couvertes · Vapeur sèche · Polissage",
    capacity: 2, waitGuaranteeMin: 10, rating: 4.6, reviewsCount: 21, verified: true, map: [31, 69],
    autoConfirm: true, offPeak: true, bufferMin: 10,
    legal: {
      rc: "RC 102445 · Tribunal Commerce Marrakech", ice: "003109481000019", patente: "45299104",
      agrement: "Charte Qualité NHANIK #NQ-2026-019", insurance: "RC Pro RMA Watanya valide jusqu’au 30/06/2027", inspectedAt: "2026-11-11",
      certs: [
        { title: "Certificat Vérification Terrain NHANIK", ref: "NQ-2026-019", status: "Valide" },
        { title: "Attestation RC & ICE Vérifiés", ref: "ICE-003109481", status: "Conforme" },
      ],
    },
    packages: [
      { name: "Lavage Express Extérieur", duration: 20, price: 40, capacity: 2 },
      { name: "Lavage Complet Int./Ext.", duration: 35, price: 60, capacity: 2 },
    ],
    templates: [
      { time: "10:00", discount: 15 }, { time: "11:30", discount: 0 }, { time: "15:00", discount: 0 },
      { time: "16:30", discount: 0 }, { time: "18:00", discount: 10 },
    ],
    closedTimes: ["16:30"],
  },
  {
    id: "prov-garage",
    owner: { name: "Direction Atelier Aïn Sebaâ", email: "atelier@garagemoderne.ma", phone: "0522340011" },
    name: "Garage Moderne Aïn Sebaâ", typeId: "garage", city: "Casablanca", district: "Aïn Sebaâ",
    address: "Zone Industrielle Aïn Sebaâ, Casablanca", hours: "08h30 – 19h00",
    equipment: "4 ponts élévateurs · Valise diagnostic OBD2 · 7 mécaniciens",
    capacity: 4, waitGuaranteeMin: 10, rating: 4.5, reviewsCount: 18, verified: true, map: [43, 40],
    autoConfirm: false, offPeak: true, bufferMin: 15,
    legal: {
      rc: "RC 389102 · Tribunal Commerce Casablanca", ice: "001928374000081", patente: "31204910",
      agrement: "Label Atelier Forfait Transparent #NF-2026-08", insurance: "RC Atelier & Véhicules confiés Wafa Assurance", inspectedAt: "2026-11-10",
      certs: [
        { title: "Label Forfaits Vidange & Freinage Fermes", ref: "NF-2026-08", status: "Valide" },
        { title: "Attestation RC & ICE Vérifiés", ref: "ICE-001928374", status: "Conforme" },
        { title: "Assurance Dommages Véhicules Confiés", ref: "WAFA-AT-882", status: "Active" },
      ],
    },
    packages: [
      { name: "Forfait Vidange 5W30 + Filtre Huile", duration: 45, price: 490, capacity: 4 },
      { name: "Diagnostic Électronique Complet", duration: 30, price: 180, capacity: 2 },
      { name: "Remplacement Plaquettes Avant + Contrôle", duration: 50, price: 390, capacity: 2 },
    ],
    templates: [{ time: "09:00", discount: 0 }, { time: "14:00", discount: 10 }, { time: "16:00", discount: 0 }],
  },
  {
    id: "prov-dekra",
    owner: { name: "Responsable Centre DEKRA", email: "almassar@dekra-vt.ma", phone: "0524330218" },
    name: "Centre DEKRA Al Massar", typeId: "visite", city: "Marrakech", district: "Al Massar",
    address: "Quartier Al Massar, Marrakech", hours: "08h30 – 18h30",
    equipment: "2 lignes VL informatisées · 5 techniciens agréés",
    capacity: 2, waitGuaranteeMin: 10, rating: 4.7, reviewsCount: 42, verified: true, map: [38, 63],
    autoConfirm: true, offPeak: false, bufferMin: 5,
    legal: {
      rc: "RC 77412 · Tribunal Commerce Marrakech", ice: "001552839000033", patente: "45009182",
      agrement: "Agrément Ministère Transport / NARSA N° VT-04-118", insurance: "Conformité réglementaire NARSA · Tarifs officiels", inspectedAt: "2026-11-09",
      certs: [
        { title: "Agrément Officiel NARSA Contrôle Technique VL", ref: "VT-04-118", status: "Agréé" },
        { title: "Attestation Tarifs Réglementés Affichés", ref: "NARSA-2026", status: "Conforme" },
      ],
    },
    packages: [
      { name: "Visite Technique Périodique (Essence/Diesel)", duration: 25, price: 360, capacity: 2 },
      { name: "Contrôle Mutation Carte Grise", duration: 25, price: 360, capacity: 2 },
    ],
    templates: [{ time: "09:15", discount: 0 }, { time: "14:45", discount: 0 }, { time: "16:30", discount: 0 }],
  },
  {
    id: "prov-plaques",
    owner: { name: "Youssef Alami", email: "agdal@expressplaques.ma", phone: "0537770921" },
    name: "Express Plaques Rabat Agdal", typeId: "plaques", city: "Rabat", district: "Agdal",
    address: "Avenue Fal Ould Oumeir, Agdal, Rabat", hours: "09h00 – 19h30",
    equipment: "1 atelier presse homologuée · Rivetage rapide",
    capacity: 1, waitGuaranteeMin: 5, rating: 4.9, reviewsCount: 27, verified: true, map: [49, 31],
    autoConfirm: true, offPeak: false, bufferMin: 5,
    legal: {
      rc: "RC 118904 · Tribunal Commerce Rabat", ice: "002664910000052", patente: "25881034",
      agrement: "Homologation Norme Marocaine Plaques", insurance: "RC Artisan & Pose", inspectedAt: "2026-11-11",
      certs: [
        { title: "Homologation Caractères & Dimensions Légales", ref: "NM-PLQ-2025", status: "Homologué" },
        { title: "Attestation RC & ICE Vérifiés", ref: "ICE-002664910", status: "Conforme" },
      ],
    },
    packages: [
      { name: "Jeu de Plaques Aluminium + Pose", duration: 15, price: 140, capacity: 1 },
      { name: "Jeu de Plaques Plexiglas + Pose", duration: 15, price: 240, capacity: 1 },
    ],
    templates: [{ time: "09:30", discount: 0 }, { time: "11:00", discount: 0 }, { time: "16:00", discount: 0 }],
  },
  {
    id: "prov-tanger",
    owner: { name: "Karima Bouzid", email: "contact@detroitautowash.ma", phone: "0539400812" },
    name: "Détroit Auto Wash & Care", typeId: "lavage", city: "Tanger", district: "Malabata",
    address: "Corniche Malabata, Tanger", hours: "08h30 – 20h30",
    equipment: "3 pistes couvertes · Traitement céramique",
    capacity: 3, waitGuaranteeMin: 10, rating: 4.7, reviewsCount: 11, verified: false, map: [56, 14],
    autoConfirm: true, offPeak: true, bufferMin: 5,
    legal: {
      rc: "RC 142880 · Tribunal Commerce Tanger", ice: "003481920000011", patente: "51209341",
      agrement: "Dossier Pilote Nord en cours d’inspection", insurance: "RC Pro Sanlam valide 2027", inspectedAt: null,
      certs: [{ title: "Extrait RC & ICE Déposé", ref: "ICE-003481920", status: "En attente" }],
    },
    packages: [
      { name: "Lavage Express Extérieur", duration: 20, price: 45, capacity: 3 },
      { name: "Lavage Complet Int./Ext.", duration: 35, price: 70, capacity: 3 },
    ],
    templates: [{ time: "10:00", discount: 10 }, { time: "15:00", discount: 0 }],
  },
  {
    id: "prov-fes",
    owner: { name: "Omar Fassi Fihri", email: "atelier@saissmeca.ma", phone: "0535641190" },
    name: "Saïss Mécanique & Diagnostic", typeId: "garage", city: "Fès", district: "Route d'Immouzzer",
    address: "Av. des FAR, Fès", hours: "08h30 – 18h30",
    equipment: "3 ponts · Géométrie laser · Vidange constructeur",
    capacity: 3, waitGuaranteeMin: 10, rating: 4.6, reviewsCount: 9, verified: false, map: [65, 36],
    autoConfirm: false, offPeak: true, bufferMin: 10,
    legal: {
      rc: "RC 61209 · Tribunal Commerce Fès", ice: "002910485000077", patente: "18402911",
      agrement: "Label Forfait Transparent · Audit programmé", insurance: "RC Pro Zurich Maroc", inspectedAt: null,
      certs: [{ title: "Dossier Juridique RC & Patente", ref: "RC-61209-FES", status: "En attente" }],
    },
    packages: [{ name: "Forfait Vidange Synthétique + Filtres", duration: 45, price: 460, capacity: 3 }],
    templates: [{ time: "09:30", discount: 0 }, { time: "14:30", discount: 10 }],
  },
];

const clients = [
  { name: "Karim Bennani", phone: "0661482019", email: "karim.bennani@mail.ma", city: "Marrakech", vehicle: { brand: "Dacia Duster 1.5 dCi", plate: "48291 | أ | 26", year: "2022", km: "54 200 km" } },
  { name: "Salma El Idrissi", phone: "0670112233", email: null, city: "Marrakech", vehicle: { brand: "Renault Clio 5", plate: "12450 | ب | 26", year: "2021", km: "38 000 km" } },
  { name: "Youssef Tazi", phone: "0663821455", email: null, city: "Marrakech", vehicle: { brand: "Peugeot 208", plate: "67102 | د | 26", year: "2020", km: "71 500 km" } },
  { name: "Nadia Benali", phone: "0668910412", email: null, city: "Marrakech", vehicle: { brand: "Hyundai Tucson", plate: "88320 | ه | 26", year: "2023", km: "21 300 km" } },
  { name: "Omar Chraïbi", phone: "0661954320", email: null, city: "Casablanca", vehicle: { brand: "Volkswagen Golf 8", plate: "31904 | أ | 1", year: "2022", km: "44 800 km" } },
  { name: "Mehdi Berrada", phone: "0662347890", email: null, city: "Rabat", vehicle: { brand: "Toyota Corolla Hybrid", plate: "55019 | ب | 6", year: "2023", km: "18 900 km" } },
  { name: "Imane Lahlou", phone: "0661007788", email: null, city: "Casablanca", vehicle: { brand: "Kia Sportage", plate: "20931 | و | 1", year: "2021", km: "63 000 km" } },
  { name: "Hamza Ouazzani", phone: "0677123456", email: null, city: "Marrakech", vehicle: { brand: "Fiat Tipo", plate: "70412 | أ | 26", year: "2019", km: "98 400 km" } },
  { name: "Leila Sqalli", phone: "0655443322", email: null, city: "Rabat", vehicle: { brand: "Citroën C3", plate: "33018 | ج | 6", year: "2020", km: "57 200 km" } },
  { name: "Anouar Kettani", phone: "0699887766", email: null, city: "Casablanca", vehicle: { brand: "Skoda Octavia", plate: "90127 | ب | 1", year: "2022", km: "40 100 km" } },
];

/* Générateur pseudo-aléatoire déterministe pour un historique reproductible. */
let seed = 20261202;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

const COMMENTS = [
  "Zéro attente, véhicule impeccable.",
  "Créneau respecté et tarif exact.",
  "Passage à l'heure pile, tarif officiel affiché.",
  "Très pro, je recommande.",
  "Accueil rapide, prix conforme à l’annonce.",
  "Bon travail, un peu d’attente à la remise.",
];

async function main() {
  console.log("→ Nettoyage…");
  await prisma.$transaction([
    prisma.activity.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.slot.deleteMany(),
    prisma.package.deleteMany(),
    prisma.provider.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.user.deleteMany(),
    prisma.category.deleteMany(),
    prisma.contactMessage.deleteMany(),
    prisma.platformSettings.deleteMany(),
  ]);
  await prisma.$executeRawUnsafe(`ALTER SEQUENCE "Booking_ref_seq" RESTART WITH 101`);

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.platformSettings.create({
    data: { id: 1, maxWaitMinutes: 10, requireRcIceVerification: true, allowGuestBooking: true, whatsappDispatch: true, activeCities: ["Marrakech", "Casablanca", "Rabat", "Tanger", "Fès", "Agadir"] },
  });
  await prisma.category.createMany({ data: categories });

  console.log("→ Comptes…");
  await prisma.user.create({ data: { role: "ADMIN", name: "Anas Haddou", email: "admin@nhanik.ma", phone: "0600452026", passwordHash: hash } });

  const clientRows = [];
  for (const [i, c] of clients.entries()) {
    const created = await prisma.user.create({
      data: {
        role: "CLIENT", name: c.name, phone: c.phone, email: c.email, city: c.city, passwordHash: hash,
        createdAt: new Date(Date.now() - (200 - i * 12) * 86400000),
        vehicles: { create: { ...c.vehicle, isPrimary: true } },
      },
    });
    clientRows.push({ ...created, vehicleLabel: `${c.vehicle.brand.split(" ").slice(0, 2).join(" ")} · ${c.vehicle.plate}` });
  }
  // Suspension d'un compte pour la démo admin
  await prisma.user.update({ where: { id: clientRows[9].id }, data: { status: "SUSPENDED" } });

  console.log("→ Prestataires…");
  const pkgByProvider = new Map<string, { id: string; name: string; duration: number; price: number }[]>();
  for (const p of providers) {
    const owner = await prisma.user.create({
      data: { role: "PROVIDER", name: p.owner.name, email: p.owner.email, phone: p.owner.phone, city: p.city, passwordHash: hash },
    });
    await prisma.provider.create({
      data: {
        id: p.id, ownerId: owner.id, name: p.name, typeId: p.typeId, city: p.city, district: p.district, address: p.address,
        hours: p.hours, equipment: p.equipment, capacity: p.capacity, waitGuaranteeMin: p.waitGuaranteeMin,
        rating: p.rating, reviewsCount: p.reviewsCount, verificationStatus: p.verified ? "VERIFIED" : "PENDING",
        mapX: p.map[0], mapY: p.map[1], autoConfirm: p.autoConfirm, offPeakDiscountEnabled: p.offPeak, bufferMin: p.bufferMin,
        rc: p.legal.rc, ice: p.legal.ice, patente: p.legal.patente, agrement: p.legal.agrement, insurance: p.legal.insurance,
        inspectedAt: p.legal.inspectedAt ? new Date(`${p.legal.inspectedAt}T10:00:00Z`) : null,
        certs: p.legal.certs, slotTemplates: p.templates,
        packages: { create: p.packages.map((k, i) => ({ ...k, sortOrder: i })) },
      },
    });
    pkgByProvider.set(p.id, await prisma.package.findMany({ where: { providerId: p.id }, orderBy: { sortOrder: "asc" } }));
  }

  console.log("→ Historique de réservations (6 mois)…");
  const today = localDate();
  const history: Prisma.BookingCreateManyInput[] = [];
  for (let dayOffset = -180; dayOffset <= -1; dayOffset++) {
    const date = addDays(today, dayOffset);
    const ramp = 0.45 + 0.55 * ((dayOffset + 180) / 180); // activité croissante sur la période pilote
    for (const p of providers.filter((x) => x.verified)) {
      const base = p.id === "prov-atlas" ? 4 : p.typeId === "lavage" ? 2.5 : 1.2;
      const n = Math.round(base * ramp * (0.5 + rand()));
      const pkgs = pkgByProvider.get(p.id)!;
      for (let k = 0; k < n; k++) {
        const t = pick(p.templates);
        const pkg = pick(pkgs);
        const client = pick(clientRows.slice(0, 9));
        const price = Math.round(pkg.price * (1 - t.discount / 100));
        const cancelled = rand() < 0.06;
        const rated = !cancelled && rand() < 0.35;
        history.push({
          clientId: client.id, providerId: p.id, packageId: pkg.id, serviceName: pkg.name,
          date, time: t.time, startsAt: zonedToUtc(date, t.time),
          basePrice: pkg.price, discount: t.discount, price, duration: pkg.duration,
          stage: (cancelled ? "cancelled" : "completed") as BookingStage,
          note: cancelled ? "Annulé par le client — créneau libéré." : "Prestation finalisée et réglée sur place.",
          clientName: client.name, clientPhone: client.phone!, vehicleLabel: client.vehicleLabel,
          feedbackScore: rated ? pick([8, 9, 9, 10, 10]) : null,
          feedbackComment: rated ? pick(COMMENTS) : null,
          feedbackAt: rated ? zonedToUtc(addDays(date, 0), "20:00") : null,
          createdAt: zonedToUtc(addDays(date, -1), "18:00"),
        });
      }
    }
  }
  await prisma.booking.createMany({ data: history });

  console.log("→ Journée en cours…");
  // Créneaux du jour pour tous les prestataires, puis réservations « live » rattachées aux créneaux.
  for (const p of providers) {
    await prisma.slot.createMany({
      data: p.templates.map((t) => ({
        providerId: p.id, date: today, time: t.time,
        discount: p.offPeak ? t.discount : 0,
        status: p.closedTimes?.includes(t.time) ? ("CLOSED" as const) : ("OPEN" as const),
      })),
    });
  }
  const slotOf = (providerId: string, time: string) =>
    prisma.slot.findUniqueOrThrow({ where: { providerId_date_time: { providerId, date: today, time } } });

  const live: { prov: string; pkgIdx: number; time: string; client: number; stage: BookingStage; note: string; score?: number; comment?: string }[] = [
    { prov: "prov-garage", pkgIdx: 0, time: "09:00", client: 0, stage: "completed", note: "Vidange effectuée, niveau vérifié.", score: 9, comment: "Créneau respecté et tarif exact." },
    { prov: "prov-dekra", pkgIdx: 0, time: "09:15", client: 4, stage: "completed", note: "Visite technique validée sans contre-visite.", score: 9, comment: "Passage à l'heure pile, tarif officiel affiché." },
    { prov: "prov-atlas", pkgIdx: 2, time: "09:30", client: 1, stage: "completed", note: "Créneau heure creuse (-15%) honoré en 50 min.", score: 10, comment: "Zéro attente, véhicule impeccable." },
    { prov: "prov-plaques", pkgIdx: 1, time: "11:00", client: 5, stage: "checked_in", note: "Plaques pressées, rivetage en cours." },
    { prov: "prov-atlas", pkgIdx: 0, time: "14:30", client: 2, stage: "ready", note: "Traitement terminé ! Véhicule garé en zone remise." },
    { prov: "prov-atlas", pkgIdx: 1, time: "15:15", client: 0, stage: "in_progress", note: "Piste 2 en cours — séchage microfibre dans 10 min" },
    { prov: "prov-atlas", pkgIdx: 1, time: "16:00", client: 3, stage: "confirmed", note: "Créneau confirmé — rappel WhatsApp envoyé." },
  ];
  for (const l of live) {
    const slot = await slotOf(l.prov, l.time);
    const pkg = pkgByProvider.get(l.prov)![l.pkgIdx];
    const c = clientRows[l.client];
    await prisma.booking.create({
      data: {
        clientId: c.id, providerId: l.prov, packageId: pkg.id, slotId: slot.id, serviceName: pkg.name,
        date: today, time: l.time, startsAt: zonedToUtc(today, l.time),
        basePrice: pkg.price, discount: slot.discount, price: Math.round(pkg.price * (1 - slot.discount / 100)), duration: pkg.duration,
        stage: l.stage, note: l.note, clientName: c.name, clientPhone: c.phone!, vehicleLabel: c.vehicleLabel,
        feedbackScore: l.score ?? null, feedbackComment: l.comment ?? null, feedbackAt: l.score ? new Date() : null,
      },
    });
  }
  // Un RDV à venir demain pour Karim
  {
    const tomorrow = addDays(today, 1);
    const p = providers[0];
    await prisma.slot.createMany({ data: p.templates.map((t) => ({ providerId: p.id, date: tomorrow, time: t.time, discount: t.discount })) });
    const slot = await prisma.slot.findUniqueOrThrow({ where: { providerId_date_time: { providerId: p.id, date: tomorrow, time: "10:30" } } });
    const pkg = pkgByProvider.get(p.id)![2];
    const c = clientRows[0];
    await prisma.booking.create({
      data: {
        clientId: c.id, providerId: p.id, packageId: pkg.id, slotId: slot.id, serviceName: pkg.name,
        date: tomorrow, time: "10:30", startsAt: zonedToUtc(tomorrow, "10:30"),
        basePrice: pkg.price, discount: 15, price: Math.round(pkg.price * 0.85), duration: pkg.duration,
        stage: "confirmed", note: "Créneau confirmé — en attente d’arrivée au centre.",
        clientName: c.name, clientPhone: c.phone!, vehicleLabel: c.vehicleLabel,
      },
    });
  }

  const ago = (min: number) => new Date(Date.now() - min * 60000);
  await prisma.activity.createMany({
    data: [
      { providerId: "prov-tanger", actor: "Détroit Auto Wash", text: "Demande d’accréditation RC/ICE soumise (Tanger).", type: "verify", createdAt: ago(120) },
      { providerId: "prov-atlas", actor: "Salma El Idrissi", text: "Avis vérifié 10/10 publié sur Auto Clean Atlas.", type: "review", createdAt: ago(42) },
      { providerId: "prov-atlas", actor: "Auto Clean Atlas", text: "Dossier passé « Véhicule prêt » — notification client envoyée.", type: "ready", createdAt: ago(18) },
      { providerId: "prov-atlas", actor: "Auto Clean Atlas", text: "Dossier passé en traitement sur la piste 2.", type: "status", createdAt: ago(4) },
    ],
  });

  await prisma.contactMessage.create({
    data: { name: "Garage Atlas Agadir", phone: "0528221133", email: "contact@garageatlas-agadir.ma", subject: "partenariat", message: "Nous souhaitons rejoindre le réseau NHANIK à Agadir (2 ponts, vidange & diagnostic)." },
  });

  const count = await prisma.booking.count();
  console.log(`✓ Seed terminé : ${providers.length} prestataires, ${clients.length} clients, ${count} réservations.`);
  console.log(`  Mot de passe de tous les comptes démo : ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
