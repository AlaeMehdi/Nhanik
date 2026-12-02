import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireProvider } from "@/lib/http";
import { BOOKING_WINDOW_DAYS, slotsFor } from "@/lib/domain";
import { addDays, isValidDate, isValidTime, todayLocal } from "@/lib/time";

const dateSchema = z.string().refine(isValidDate, "Date invalide.");

function assertWindow(date: string) {
  const today = todayLocal();
  if (date < today) throw new HttpError(400, "Impossible de modifier une journée passée.");
  if (date > addDays(today, BOOKING_WINDOW_DAYS)) throw new HttpError(400, `Planning ouvert sur ${BOOKING_WINDOW_DAYS} jours maximum.`);
}

/** Créneaux d'une journée (générés depuis le modèle au besoin). */
export const GET = handler(async (req: Request) => {
  const user = await requireProvider();
  const d = new URL(req.url).searchParams.get("date") ?? todayLocal();
  if (!isValidDate(d)) throw new HttpError(400, "Date invalide.");
  const slots = await slotsFor([user.providerId], d);
  return ok({ date: d, slots: slots.get(user.providerId) ?? [] });
});

/** Ajout d'un créneau personnalisé sur une journée. */
export const POST = handler(async (req: Request) => {
  const user = await requireProvider();
  const body = await readJson(
    req,
    z.object({
      date: dateSchema,
      time: z.string().refine(isValidTime, "Heure invalide (format HH:MM)."),
      discount: z.number().int().min(0).max(50),
    }),
  );
  assertWindow(body.date);
  await slotsFor([user.providerId], body.date); // génère la journée d'abord
  const exists = await prisma.slot.findUnique({
    where: { providerId_date_time: { providerId: user.providerId, date: body.date, time: body.time } },
  });
  if (exists) throw new HttpError(409, `Un créneau existe déjà à ${body.time}.`);
  const slot = await prisma.slot.create({ data: { ...body, providerId: user.providerId } });
  return ok({ slot }, { status: 201 });
});

/** Ouvrir / fermer tous les créneaux d'une journée. */
export const PATCH = handler(async (req: Request) => {
  const user = await requireProvider();
  const body = await readJson(req, z.object({ date: dateSchema, status: z.enum(["OPEN", "CLOSED"]) }));
  assertWindow(body.date);
  await slotsFor([user.providerId], body.date);
  const res = await prisma.slot.updateMany({
    where: { providerId: user.providerId, date: body.date },
    data: { status: body.status },
  });
  return ok({ updated: res.count });
});
