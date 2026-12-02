import { prisma } from "@/lib/db";
import { handler, HttpError, ok, requireUser, type RouteCtx } from "@/lib/http";
import { bookingRef, logActivity, serializeBooking } from "@/lib/domain";

/** Annulation par le client — possible tant que le véhicule n'est pas réceptionné. */
export const POST = handler(async (_req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireUser("CLIENT");
  const { id } = await ctx.params;
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b || b.clientId !== user.id) throw new HttpError(404, "Réservation introuvable.");
  if (b.stage !== "confirmed") throw new HttpError(409, "Ce rendez-vous ne peut plus être annulé (véhicule déjà pris en charge).");

  const updated = await prisma.booking.update({
    where: { id },
    data: { stage: "cancelled", note: "Annulé par le client — créneau libéré." },
    include: { provider: { select: { name: true, city: true, typeId: true } } },
  });
  await logActivity(b.clientName, `Réservation ${bookingRef(b.ref)} annulée — créneau ${b.time} libéré.`, "cancel", b.providerId);
  return ok({ booking: serializeBooking(updated) });
});
