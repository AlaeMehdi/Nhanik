import "server-only";
import { prisma } from "./db";
import { getCurrentUser } from "./auth";

/** Utilisateur connecté + véhicules (même forme que GET /api/auth/me). */
export async function getMe() {
  const user = await getCurrentUser();
  if (!user) return null;
  const vehicles =
    user.role === "CLIENT"
      ? await prisma.vehicle.findMany({
          where: { userId: user.id },
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: { id: true, brand: true, plate: true, year: true, km: true, isPrimary: true },
        })
      : [];
  return { ...user, vehicles };
}
