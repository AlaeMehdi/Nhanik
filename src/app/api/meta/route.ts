import { prisma } from "@/lib/db";
import { handler, ok } from "@/lib/http";
import { getSettings } from "@/lib/domain";

/** Paramètres publics de la plateforme (villes, SLA, règles de réservation, métiers). */
export const GET = handler(async () => {
  const [settings, categories, cities] = await Promise.all([
    getSettings(),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.provider.findMany({ distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
  ]);
  return ok({
    maxWaitMinutes: settings.maxWaitMinutes,
    allowGuestBooking: settings.allowGuestBooking,
    requireRcIceVerification: settings.requireRcIceVerification,
    activeCities: settings.activeCities,
    providerCities: cities.map((c) => c.city),
    categories: categories.map((c) => ({ id: c.id, name: c.name, providerLabel: c.providerLabel, active: c.active })),
  });
});
