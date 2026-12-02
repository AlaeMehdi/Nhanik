import { prisma } from "@/lib/db";
import { handler, HttpError, ok, type RouteCtx } from "@/lib/http";
import { slotsFor } from "@/lib/domain";
import { serializeProvider } from "@/lib/providers";
import { isValidDate, todayLocal, formatDateFr } from "@/lib/time";

export const GET = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const d = url.searchParams.get("date");
  const date = isValidDate(d) ? d : todayLocal();

  const p = await prisma.provider.findUnique({ where: { id }, include: { category: true, packages: true } });
  if (!p) throw new HttpError(404, "Prestataire introuvable.");

  const [slots, reviews] = await Promise.all([
    slotsFor([p.id], date),
    prisma.booking.findMany({
      where: { providerId: p.id, feedbackScore: { not: null } },
      orderBy: { feedbackAt: "desc" },
      take: 8,
      select: { clientName: true, serviceName: true, feedbackScore: true, feedbackComment: true, feedbackAt: true },
    }),
  ]);

  return ok({
    date,
    provider: serializeProvider(p, slots.get(p.id) ?? []),
    reviews: reviews.map((r) => ({
      clientName: r.clientName.split(" ")[0] + " " + (r.clientName.split(" ")[1]?.[0] ?? "") + ".",
      serviceName: r.serviceName,
      score: r.feedbackScore!,
      comment: r.feedbackComment ?? "",
      date: formatDateFr(r.feedbackAt),
    })),
  });
});
