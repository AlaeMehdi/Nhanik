import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireProvider, type RouteCtx } from "@/lib/http";
import { bookingRef, logActivity, serializeBooking, STAGE_LABELS, STAGE_NOTES } from "@/lib/domain";

const schema = z.object({
  stage: z.enum(["confirmed", "checked_in", "in_progress", "ready", "completed", "cancelled"]),
  note: z.string().trim().max(300).optional(),
});

/** Mise à jour du statut atelier — visible instantanément côté client. */
export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireProvider();
  const { id } = await ctx.params;
  const { stage, note } = await readJson(req, schema);

  const b = await prisma.booking.findUnique({ where: { id }, include: { provider: { select: { name: true } } } });
  if (!b || b.providerId !== user.providerId) throw new HttpError(404, "Réservation introuvable.");
  if (b.stage === "cancelled" && stage !== "cancelled") throw new HttpError(409, "Un dossier annulé ne peut pas être réactivé.");

  const updated = await prisma.booking.update({
    where: { id },
    data: { stage, note: note || STAGE_NOTES[stage] },
    include: { provider: { select: { name: true, city: true, typeId: true } } },
  });
  await logActivity(b.provider.name, `Dossier ${bookingRef(b.ref)} passé au statut « ${STAGE_LABELS[stage]} ».`, stage === "ready" ? "ready" : "status", b.providerId);
  return ok({ booking: serializeBooking(updated) });
});
