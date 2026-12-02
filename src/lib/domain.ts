import "server-only";
import { prisma } from "./db";
import { addDays, formatDayLabel, isValidTime, localTime, todayLocal } from "./time";
import type { Booking, Provider, Slot } from "@/generated/prisma/client";

/* ---------------------------------------------------------------- Créneaux */

export const BOOKING_WINDOW_DAYS = 30;

export type SlotTemplate = { time: string; discount: number };

export type SlotView = {
  id: string;
  date: string;
  time: string;
  discount: number;
  offPeak: boolean;
  status: "open" | "closed" | "full" | "past";
  booked: number;
  capacity: number;
  remaining: number;
};

function templatesOf(p: Pick<Provider, "slotTemplates">): SlotTemplate[] {
  const raw = Array.isArray(p.slotTemplates) ? (p.slotTemplates as unknown[]) : [];
  return raw
    .map((t) => t as Partial<SlotTemplate>)
    .filter((t): t is SlotTemplate => isValidTime(t.time))
    .map((t) => ({ time: t.time, discount: Number(t.discount) || 0 }));
}

/** Crée les créneaux d'une journée à partir du modèle du prestataire s'ils n'existent pas encore. */
export async function ensureSlots(providerIds: string[], date: string) {
  const today = todayLocal();
  if (date < today || date > addDays(today, BOOKING_WINDOW_DAYS)) return;
  const providers = await prisma.provider.findMany({
    where: { id: { in: providerIds } },
    select: { id: true, slotTemplates: true, offPeakDiscountEnabled: true },
  });
  const existing = await prisma.slot.groupBy({
    by: ["providerId"],
    where: { providerId: { in: providerIds }, date },
  });
  const hasSlots = new Set(existing.map((e) => e.providerId));
  const data = providers
    .filter((p) => !hasSlots.has(p.id))
    .flatMap((p) =>
      templatesOf(p).map((t) => ({
        providerId: p.id,
        date,
        time: t.time,
        discount: p.offPeakDiscountEnabled ? t.discount : 0,
      })),
    );
  if (data.length) await prisma.slot.createMany({ data, skipDuplicates: true });
}

type SlotWithCount = Slot & { _count: { bookings: number } };

export function toSlotView(s: SlotWithCount, capacity: number): SlotView {
  const today = todayLocal();
  const isPast = s.date < today || (s.date === today && s.time <= localTime());
  const booked = s._count.bookings;
  const remaining = Math.max(0, capacity - booked);
  let status: SlotView["status"] = "open";
  if (isPast) status = "past";
  else if (s.status === "CLOSED") status = "closed";
  else if (remaining === 0) status = "full";
  return { id: s.id, date: s.date, time: s.time, discount: s.discount, offPeak: s.discount > 0, status, booked, capacity, remaining };
}

export const activeBookingsCount = {
  _count: { select: { bookings: { where: { stage: { not: "cancelled" as const } } } } },
};

/** Créneaux d'une liste de prestataires pour une date (générés au besoin). */
export async function slotsFor(providerIds: string[], date: string): Promise<Map<string, SlotView[]>> {
  await ensureSlots(providerIds, date);
  const [slots, providers] = await Promise.all([
    prisma.slot.findMany({
      where: { providerId: { in: providerIds }, date },
      include: activeBookingsCount,
      orderBy: { time: "asc" },
    }),
    prisma.provider.findMany({ where: { id: { in: providerIds } }, select: { id: true, capacity: true } }),
  ]);
  const cap = new Map(providers.map((p) => [p.id, p.capacity]));
  const out = new Map<string, SlotView[]>();
  for (const s of slots) {
    const list = out.get(s.providerId) ?? [];
    list.push(toSlotView(s, cap.get(s.providerId) ?? 1));
    out.set(s.providerId, list);
  }
  return out;
}

/* ---------------------------------------------------------------- Réservations */

export const STAGE_NOTES: Record<string, string> = {
  confirmed: "Créneau confirmé — en attente d’arrivée au centre.",
  checked_in: "Véhicule réceptionné à l’atelier.",
  in_progress: "Intervention en cours sur poste dédié.",
  ready: "Traitement terminé ! Votre véhicule est prêt à la récupération.",
  completed: "Prestation finalisée et réglée sur place.",
  cancelled: "Dossier annulé par l’atelier.",
};

export const STAGE_LABELS: Record<string, string> = {
  confirmed: "Confirmé",
  checked_in: "Véhicule arrivé",
  in_progress: "En cours",
  ready: "Véhicule prêt",
  completed: "Terminé",
  cancelled: "Annulé",
};

export function bookingRef(ref: number) {
  return `NH-${ref}`;
}

export function serializeBooking(b: Booking & { provider?: { name: string; city: string; typeId: string } | null }) {
  return {
    id: b.id,
    ref: bookingRef(b.ref),
    clientId: b.clientId,
    providerId: b.providerId,
    providerName: b.provider?.name ?? "",
    providerCity: b.provider?.city ?? "",
    providerType: b.provider?.typeId ?? "",
    serviceName: b.serviceName,
    date: b.date,
    dateLabel: formatDayLabel(b.date),
    time: b.time,
    basePrice: b.basePrice,
    discount: b.discount,
    price: b.price,
    duration: b.duration,
    stage: b.stage,
    note: b.note,
    clientName: b.clientName,
    clientPhone: b.clientPhone,
    vehicleLabel: b.vehicleLabel,
    feedback: b.feedbackScore != null ? { score: b.feedbackScore, comment: b.feedbackComment ?? "" } : null,
    createdAt: b.createdAt.toISOString(),
  };
}

export type BookingDTO = ReturnType<typeof serializeBooking>;

/* ---------------------------------------------------------------- Journal */

export async function logActivity(actor: string, text: string, type = "info", providerId?: string | null) {
  await prisma.activity.create({ data: { actor, text, type, providerId: providerId ?? null } });
}

export async function getSettings() {
  return prisma.platformSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}
