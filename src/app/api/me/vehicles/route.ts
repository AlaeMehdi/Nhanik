import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, ok, readJson, requireUser } from "@/lib/http";

const schema = z.object({
  brand: z.string().trim().min(2, "Modèle requis.").max(80),
  plate: z.string().trim().min(2, "Immatriculation requise.").max(40),
  year: z.string().trim().max(4).optional(),
  km: z.string().trim().max(30).optional(),
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser("CLIENT");
  const data = await readJson(req, schema);
  const count = await prisma.vehicle.count({ where: { userId: user.id } });
  const vehicle = await prisma.vehicle.create({ data: { ...data, userId: user.id, isPrimary: count === 0 } });
  return ok({ vehicle }, { status: 201 });
});
