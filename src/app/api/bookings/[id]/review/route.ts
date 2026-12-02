import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireUser, type RouteCtx } from "@/lib/http";
import { logActivity, serializeBooking } from "@/lib/domain";

const schema = z.object({
  score: z.number().int().min(1).max(10),
  comment: z.string().trim().max(500).optional(),
});

/** Avis vérifié : seul le client servi peut noter, une seule fois, une fois le véhicule prêt. */
export const POST = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireUser("CLIENT");
  const { id } = await ctx.params;
  const { score, comment } = await readJson(req, schema);

  const result = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id } });
    if (!b || b.clientId !== user.id) throw new HttpError(404, "Réservation introuvable.");
    if (!["ready", "completed"].includes(b.stage)) throw new HttpError(409, "Vous pourrez noter la prestation une fois le véhicule prêt.");
    if (b.feedbackScore != null) throw new HttpError(409, "Vous avez déjà publié un avis pour cette prestation.");

    const provider = await tx.provider.findUniqueOrThrow({ where: { id: b.providerId } });
    // Note sur 5 = moyenne glissante des scores /10 divisés par 2
    const newCount = provider.reviewsCount + 1;
    const newRating = (provider.rating * provider.reviewsCount + score / 2) / newCount;
    await tx.provider.update({ where: { id: provider.id }, data: { rating: newRating, reviewsCount: newCount } });

    const updated = await tx.booking.update({
      where: { id },
      data: {
        feedbackScore: score,
        feedbackComment: comment || "Créneau et tarif respectés.",
        feedbackAt: new Date(),
        stage: "completed",
        note: b.stage === "ready" ? "Prestation finalisée et réglée sur place." : b.note,
      },
      include: { provider: { select: { name: true, city: true, typeId: true } } },
    });
    return { updated, providerName: provider.name };
  });

  await logActivity(user.name, `Avis vérifié ${score}/10 publié pour ${result.providerName}.`, "review", result.updated.providerId);
  return ok({ booking: serializeBooking(result.updated) });
});
