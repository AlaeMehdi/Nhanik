import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/auth";
import { handler, HttpError, ok, readJson, requireUser } from "@/lib/http";
import { emailSchema, nameSchema, passwordSchema, phoneSchema } from "@/lib/validation";

const schema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: z.union([emailSchema, z.literal("")]).optional().transform((v) => v || null),
  city: z.string().trim().max(60).optional(),
  primaryVehicle: z
    .object({
      brand: z.string().trim().min(2, "Modèle du véhicule requis.").max(80),
      plate: z.string().trim().max(40),
      km: z.string().trim().max(30).optional(),
    })
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z.union([passwordSchema, z.literal("")]).optional(),
});

export const PATCH = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await readJson(req, schema);

  const clash = await prisma.user.findFirst({
    where: { id: { not: user.id }, OR: [{ phone: body.phone }, ...(body.email ? [{ email: body.email }] : [])] },
  });
  if (clash) throw new HttpError(409, "Ce téléphone ou cet email est déjà utilisé par un autre compte.");

  let passwordHash: string | undefined;
  if (body.newPassword) {
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!body.currentPassword || !(await checkPassword(body.currentPassword, row.passwordHash))) {
      throw new HttpError(400, "Mot de passe actuel incorrect.");
    }
    passwordHash = await hashPassword(body.newPassword);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name: body.name, phone: body.phone, email: body.email, city: body.city, ...(passwordHash ? { passwordHash } : {}) },
  });

  if (body.primaryVehicle && user.role === "CLIENT") {
    const primary = await prisma.vehicle.findFirst({ where: { userId: user.id, isPrimary: true } });
    const data = { brand: body.primaryVehicle.brand, plate: body.primaryVehicle.plate || "—", km: body.primaryVehicle.km };
    if (primary) await prisma.vehicle.update({ where: { id: primary.id }, data });
    else await prisma.vehicle.create({ data: { ...data, userId: user.id, isPrimary: true } });
  }
  return ok({ ok: true });
});
