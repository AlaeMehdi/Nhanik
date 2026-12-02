import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { handler, ok } from "@/lib/http";

export const GET = handler(async () => {
  const user = await getCurrentUser();
  if (!user) return ok({ user: null });
  const vehicles =
    user.role === "CLIENT"
      ? await prisma.vehicle.findMany({
          where: { userId: user.id },
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: { id: true, brand: true, plate: true, year: true, km: true, isPrimary: true },
        })
      : [];
  return ok({ user: { ...user, vehicles } });
});
