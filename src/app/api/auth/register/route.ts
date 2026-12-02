import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { handler, HttpError, ok, readJson } from "@/lib/http";
import { clientRegisterSchema, providerRegisterSchema } from "@/lib/validation";
import { logActivity } from "@/lib/domain";
import { HOME_BY_ROLE } from "@/lib/session";

const schema = z.discriminatedUnion("kind", [
  clientRegisterSchema.extend({ kind: z.literal("client") }),
  providerRegisterSchema.extend({ kind: z.literal("provider") }),
]);

async function assertUnique(phone: string, email?: string) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ phone }, ...(email ? [{ email }] : [])] },
    select: { phone: true },
  });
  if (existing) {
    throw new HttpError(409, existing.phone === phone ? "Ce numéro est déjà associé à un compte." : "Cet email est déjà associé à un compte.");
  }
}

/** Modèle de journée par défaut pour un nouvel établissement. */
const DEFAULT_TEMPLATES = [
  { time: "10:00", discount: 10 },
  { time: "14:30", discount: 0 },
  { time: "16:30", discount: 0 },
];

export const POST = handler(async (req: Request) => {
  const body = await readJson(req, schema);

  if (body.kind === "client") {
    await assertUnique(body.phone, body.email);
    const user = await prisma.user.create({
      data: {
        role: "CLIENT",
        name: body.name,
        phone: body.phone,
        email: body.email,
        city: body.city,
        passwordHash: await hashPassword(body.password),
        vehicles: { create: { brand: body.vehicleBrand, plate: body.plate ?? "—", km: body.km, isPrimary: true } },
      },
    });
    await createSession(user.id, "CLIENT");
    return ok({ ok: true, role: "CLIENT", redirect: HOME_BY_ROLE.CLIENT, name: user.name }, { status: 201 });
  }

  await assertUnique(body.phone, body.email);
  const category = await prisma.category.findUnique({ where: { id: body.typeId } });
  if (!category) throw new HttpError(400, "Métier inconnu.");

  const user = await prisma.user.create({
    data: {
      role: "PROVIDER",
      name: body.managerName,
      phone: body.phone,
      email: body.email,
      city: body.city,
      passwordHash: await hashPassword(body.password),
      provider: {
        create: {
          name: body.establishment,
          typeId: body.typeId,
          city: body.city,
          address: body.address,
          equipment: "Équipement déclaré · Audit terrain programmé",
          rating: 5,
          reviewsCount: 0,
          rc: body.rc,
          ice: body.ice,
          patente: body.patente ?? "En cours",
          agrement: "Dossier déposé · En attente validation Admin",
          insurance: "Déclarée",
          certs: [{ title: "Dossier RC & ICE Déposé", ref: body.ice, status: "En attente" }],
          slotTemplates: DEFAULT_TEMPLATES,
          packages: { create: [{ name: "Prestation Standard", duration: category.avgDuration, price: 60, capacity: 2 }] },
        },
      },
    },
    include: { provider: true },
  });
  await logActivity(
    body.establishment,
    `Nouvel établissement inscrit (${body.city}) — en attente de vérification Admin.`,
    "verify",
    user.provider?.id,
  );
  await createSession(user.id, "PROVIDER");
  return ok({ ok: true, role: "PROVIDER", redirect: HOME_BY_ROLE.PROVIDER, name: user.name }, { status: 201 });
});
