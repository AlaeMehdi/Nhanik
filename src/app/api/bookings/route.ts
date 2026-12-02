import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, getCurrentUser, hashPassword } from "@/lib/auth";
import { handler, HttpError, ok, readJson } from "@/lib/http";
import { bookingRef, logActivity, getSettings, serializeBooking, BOOKING_WINDOW_DAYS } from "@/lib/domain";
import { nameSchema, passwordSchema, phoneSchema, emailSchema } from "@/lib/validation";
import { addDays, formatDayLabel, localTime, todayLocal, zonedToUtc } from "@/lib/time";

const schema = z.object({
  providerId: z.string().min(1),
  packageId: z.string().min(1, "Choisissez un forfait."),
  slotId: z.string().min(1, "Choisissez un créneau horaire disponible."),
  clientName: nameSchema,
  clientPhone: phoneSchema,
  vehicleLabel: z.string().trim().min(2, "Véhicule & immatriculation requis.").max(120),
  /** Création de compte à la volée (réservation invité). */
  account: z
    .object({
      password: passwordSchema,
      email: z.union([emailSchema, z.literal("")]).optional().transform((v) => v || undefined),
      city: z.string().trim().max(60).optional(),
    })
    .optional(),
});

export const POST = handler(async (req: Request) => {
  const body = await readJson(req, schema);
  const settings = await getSettings();
  let user = await getCurrentUser();

  if (user && user.role !== "CLIENT") {
    throw new HttpError(403, "Les réservations se font depuis un compte Client.");
  }

  const provider = await prisma.provider.findUnique({ where: { id: body.providerId }, include: { category: true } });
  if (!provider || !provider.category.active) throw new HttpError(404, "Prestataire indisponible.");
  if (settings.requireRcIceVerification && provider.verificationStatus !== "VERIFIED") {
    throw new HttpError(409, "Cet établissement est en cours d’audit : les réservations ouvriront après vérification RC/ICE.");
  }

  const pkg = await prisma.package.findFirst({ where: { id: body.packageId, providerId: provider.id, active: true } });
  if (!pkg) throw new HttpError(400, "Ce forfait n’est plus disponible.");

  // Compte invité : création du profil client avant de bloquer le créneau
  if (!user) {
    if (!settings.allowGuestBooking) throw new HttpError(401, "Connectez-vous pour réserver un créneau.");
    if (!body.account) throw new HttpError(401, "Choisissez un mot de passe pour créer votre espace client.");
    const exists = await prisma.user.findFirst({
      where: { OR: [{ phone: body.clientPhone }, ...(body.account.email ? [{ email: body.account.email }] : [])] },
    });
    if (exists) throw new HttpError(409, "Un compte existe déjà avec ce numéro ou cet email : connectez-vous pour réserver.");
    const created = await prisma.user.create({
      data: {
        role: "CLIENT",
        name: body.clientName,
        phone: body.clientPhone,
        email: body.account.email,
        city: body.account.city || provider.city,
        passwordHash: await hashPassword(body.account.password),
        vehicles: { create: { brand: body.vehicleLabel.split("·")[0].trim(), plate: body.vehicleLabel.split("·")[1]?.trim() || "—", isPrimary: true } },
      },
    });
    await createSession(created.id, "CLIENT");
    user = { id: created.id, role: "CLIENT", name: created.name, email: created.email, phone: created.phone, city: created.city, providerId: null };
  }
  const clientId = user.id;

  const booking = await prisma.$transaction(async (tx) => {
    // Verrou sur la ligne du créneau : sérialise les réservations concurrentes
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Slot" WHERE id = ${body.slotId} FOR UPDATE`;
    if (!locked.length) throw new HttpError(404, "Créneau introuvable.");
    const slot = await tx.slot.findUniqueOrThrow({ where: { id: body.slotId } });
    if (slot.providerId !== provider.id) throw new HttpError(400, "Ce créneau n’appartient pas à ce prestataire.");
    if (slot.status !== "OPEN") throw new HttpError(409, "Ce créneau a été fermé par l’atelier.");

    const today = todayLocal();
    if (slot.date < today || (slot.date === today && slot.time <= localTime())) throw new HttpError(409, "Ce créneau est déjà passé.");
    if (slot.date > addDays(today, BOOKING_WINDOW_DAYS)) throw new HttpError(400, "Réservation trop lointaine.");

    const booked = await tx.booking.count({ where: { slotId: slot.id, stage: { not: "cancelled" } } });
    if (booked >= provider.capacity) throw new HttpError(409, "Ce créneau vient d’être complété. Choisissez une autre heure.");
    const dup = await tx.booking.count({ where: { slotId: slot.id, clientId, stage: { not: "cancelled" } } });
    if (dup) throw new HttpError(409, "Vous avez déjà une réservation sur ce créneau.");

    const discount = provider.offPeakDiscountEnabled ? slot.discount : 0;
    return tx.booking.create({
      data: {
        clientId,
        providerId: provider.id,
        packageId: pkg.id,
        slotId: slot.id,
        serviceName: pkg.name,
        date: slot.date,
        time: slot.time,
        startsAt: zonedToUtc(slot.date, slot.time),
        basePrice: pkg.price,
        discount,
        price: Math.round(pkg.price * (1 - discount / 100)),
        duration: pkg.duration,
        stage: "confirmed",
        note: provider.autoConfirm
          ? "Créneau réservé — en attente d’arrivée au centre."
          : "Créneau réservé — l’atelier confirme votre prise en charge sous 15 min.",
        clientName: body.clientName,
        clientPhone: body.clientPhone,
        vehicleLabel: body.vehicleLabel,
      },
      include: { provider: { select: { name: true, city: true, typeId: true } } },
    });
  });

  await logActivity(
    body.clientName,
    `Nouvelle réservation ${bookingRef(booking.ref)} chez ${provider.name} (${formatDayLabel(booking.date)} · ${booking.time}).`,
    "booking",
    provider.id,
  );
  return ok({ booking: serializeBooking(booking) }, { status: 201 });
});
