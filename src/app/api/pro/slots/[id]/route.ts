import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireProvider, type RouteCtx } from "@/lib/http";
import { todayLocal } from "@/lib/time";

const schema = z.object({
  status: z.enum(["OPEN", "CLOSED"]).optional(),
  discount: z.number().int().min(0).max(50).optional(),
});

/** Ouvre/ferme un créneau ou change sa remise. Les réservations existantes restent valables. */
export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireProvider();
  const { id } = await ctx.params;
  const data = await readJson(req, schema);
  const slot = await prisma.slot.findUnique({ where: { id } });
  if (!slot || slot.providerId !== user.providerId) throw new HttpError(404, "Créneau introuvable.");
  if (slot.date < todayLocal()) throw new HttpError(400, "Impossible de modifier un créneau passé.");
  const updated = await prisma.slot.update({ where: { id }, data });
  return ok({ slot: updated });
});

/** Supprime un créneau sans réservation active. */
export const DELETE = handler(async (_req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireProvider();
  const { id } = await ctx.params;
  const slot = await prisma.slot.findUnique({ where: { id } });
  if (!slot || slot.providerId !== user.providerId) throw new HttpError(404, "Créneau introuvable.");
  const active = await prisma.booking.count({ where: { slotId: id, stage: { not: "cancelled" } } });
  if (active) throw new HttpError(409, "Ce créneau contient des réservations : fermez-le plutôt que de le supprimer.");
  await prisma.slot.delete({ where: { id } });
  return ok({ ok: true });
});
