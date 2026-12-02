import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { serializeBooking } from "@/lib/domain";

export const GET = handler(async () => {
  const user = await requireUser("CLIENT");
  const bookings = await prisma.booking.findMany({
    where: { clientId: user.id },
    include: { provider: { select: { name: true, city: true, typeId: true } } },
    orderBy: [{ startsAt: "desc" }],
  });
  return ok({ bookings: bookings.map(serializeBooking) });
});
