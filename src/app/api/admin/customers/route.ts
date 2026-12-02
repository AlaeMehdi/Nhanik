import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { formatPhone } from "@/lib/auth";
import { formatDateFr } from "@/lib/time";

export const GET = handler(async () => {
  await requireUser("ADMIN");
  const users = await prisma.user.findMany({
    where: { role: "CLIENT" },
    orderBy: { createdAt: "desc" },
    include: {
      vehicles: { where: { isPrimary: true }, take: 1 },
      _count: { select: { bookings: true } },
    },
  });
  return ok({
    customers: users.map((u) => ({
      id: u.id,
      name: u.name,
      phone: formatPhone(u.phone),
      email: u.email,
      city: u.city ?? "—",
      vehicle: u.vehicles[0]?.brand ?? "—",
      bookings: u._count.bookings,
      status: u.status,
      joinedAt: formatDateFr(u.createdAt),
    })),
  });
});
