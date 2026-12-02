import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { serializeBooking } from "@/lib/domain";
import type { BookingStage, Prisma } from "@/generated/prisma/client";

const STAGES = ["confirmed", "checked_in", "in_progress", "ready", "completed", "cancelled"];

/** Monitoring des réservations, filtré côté serveur. */
export const GET = handler(async (req: Request) => {
  await requireUser("ADMIN");
  const sp = new URL(req.url).searchParams;
  const city = sp.get("city");
  const stage = sp.get("stage");
  const q = sp.get("q")?.trim();
  const limit = Math.min(Number(sp.get("limit")) || 200, 1000);

  const where: Prisma.BookingWhereInput = {};
  if (city && city !== "all") where.provider = { city };
  if (stage && STAGES.includes(stage)) where.stage = stage as BookingStage;
  if (q) {
    const refNum = Number(q.replace(/^nh-?/i, ""));
    where.OR = [
      { clientName: { contains: q, mode: "insensitive" } },
      { serviceName: { contains: q, mode: "insensitive" } },
      { provider: { name: { contains: q, mode: "insensitive" } } },
      ...(Number.isInteger(refNum) && refNum > 0 ? [{ ref: refNum }] : []),
    ];
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: { provider: { select: { name: true, city: true, typeId: true } } },
      orderBy: [{ date: "desc" }, { time: "desc" }],
      take: limit,
    }),
    prisma.booking.count({ where }),
  ]);
  return ok({ total, bookings: bookings.map(serializeBooking) });
});
