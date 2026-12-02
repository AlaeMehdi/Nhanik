import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { formatRelative, todayLocal } from "@/lib/time";

const MONTHS = ["Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];

export const GET = handler(async () => {
  await requireUser("ADMIN");
  const today = todayLocal();

  const [clients, newClients30, providers, categories, bookings, activities, unreadMessages] = await Promise.all([
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.user.count({ where: { role: "CLIENT", createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
    prisma.provider.findMany({ include: { category: true }, orderBy: { createdAt: "asc" } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.booking.findMany({ select: { date: true, price: true, stage: true, provider: { select: { typeId: true } } } }),
    prisma.activity.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.contactMessage.count({ where: { handled: false } }),
  ]);

  const commissionPct = new Map(categories.map((c) => [c.id, c.commissionPct]));
  const valid = bookings.filter((b) => b.stage !== "cancelled");
  const gmv = valid.reduce((s, b) => s + b.price, 0);
  const commission = Math.round(valid.reduce((s, b) => s + (b.price * (commissionPct.get(b.provider.typeId) ?? 0)) / 100, 0));
  const pending = providers.filter((p) => p.verificationStatus !== "VERIFIED");

  const monthKeys = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - (5 - i));
    return d.toISOString().slice(0, 7);
  });

  return ok({
    kpis: {
      clients,
      newClients30,
      providersVerified: providers.length - pending.length,
      providersTotal: providers.length,
      pendingCount: pending.length,
      totalBookings: bookings.length,
      validBookings: valid.length,
      todayBookings: bookings.filter((b) => b.date === today).length,
      gmv,
      commission,
      unreadMessages,
    },
    charts: {
      gmvMonthly: {
        labels: monthKeys.map((k, i) => MONTHS[Number(k.slice(5, 7)) - 1] + (i === monthKeys.length - 1 ? " (en cours)" : "")),
        values: monthKeys.map((k) => valid.filter((b) => b.date.startsWith(k)).reduce((s, b) => s + b.price, 0)),
      },
      byCategory: {
        labels: categories.map((c) => c.name),
        values: categories.map((c) => valid.filter((b) => b.provider.typeId === c.id).length),
      },
    },
    pending: pending.map((p) => ({ id: p.id, name: p.name, city: p.city, typeLabel: p.category.providerLabel, rc: p.rc, ice: p.ice })),
    activities: activities.map((a) => ({ id: a.id, actor: a.actor, text: a.text, type: a.type, time: formatRelative(a.createdAt) })),
  });
});
