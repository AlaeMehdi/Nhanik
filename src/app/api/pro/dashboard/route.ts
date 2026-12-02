import { prisma } from "@/lib/db";
import { handler, ok, requireProvider } from "@/lib/http";
import { serializeBooking, slotsFor } from "@/lib/domain";
import { serializeProvider } from "@/lib/providers";
import { formatPhone } from "@/lib/auth";
import { addDays, formatDayLabel, formatRelative, todayLocal } from "@/lib/time";

const MONTHS = ["Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];

export const GET = handler(async () => {
  const user = await requireProvider();
  const today = todayLocal();
  const p = await prisma.provider.findUniqueOrThrow({
    where: { id: user.providerId },
    include: { category: true, packages: true },
  });

  const [all, slots, activities] = await Promise.all([
    prisma.booking.findMany({
      where: { providerId: p.id },
      orderBy: [{ date: "desc" }, { time: "desc" }],
    }),
    slotsFor([p.id], today),
    prisma.activity.findMany({ where: { providerId: p.id }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const valid = all.filter((b) => b.stage !== "cancelled");
  const sum = (arr: { price: number }[]) => arr.reduce((s, b) => s + b.price, 0);

  // Revenus du jour vs moyenne des 7 jours précédents
  const revOn = (d: string) => sum(valid.filter((b) => b.date === d));
  const todayRev = revOn(today);
  const prev7 = Array.from({ length: 7 }, (_, i) => revOn(addDays(today, -(i + 1))));
  const prevAvg = prev7.reduce((a, b) => a + b, 0) / 7;
  const todayDelta = prevAvg > 0 ? Math.round(((todayRev - prevAvg) / prevAvg) * 100) : null;

  const todaySlots = slots.get(p.id) ?? [];
  const capacityToday = todaySlots.filter((s) => s.status !== "closed").reduce((s, x) => s + x.capacity, 0);
  const bookedToday = todaySlots.reduce((s, x) => s + x.booked, 0);
  const occupancy = capacityToday ? Math.round((bookedToday / capacityToday) * 100) : 0;
  const queueStages = ["confirmed", "checked_in", "in_progress", "ready"];
  const activeQueue = all.filter((b) => queueStages.includes(b.stage) && b.date <= addDays(today, 1)).length;

  // Graphiques
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const revenue7d = {
    labels: last7.map((d) => (d === today ? "Auj." : formatDayLabel(d, today).split(" ")[0].replace(".", ""))),
    values: last7.map(revOn),
  };
  const recent = all.filter((b) => b.date >= addDays(today, -30));
  const statusCounts = {
    labels: ["Confirmés", "En atelier", "Prêts", "Terminés", "Annulés"],
    values: [
      recent.filter((b) => b.stage === "confirmed").length,
      recent.filter((b) => ["checked_in", "in_progress"].includes(b.stage)).length,
      recent.filter((b) => b.stage === "ready").length,
      recent.filter((b) => b.stage === "completed").length,
      recent.filter((b) => b.stage === "cancelled").length,
    ],
  };
  const monthKeys = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - (5 - i));
    return d.toISOString().slice(0, 7);
  });
  const monthly = {
    labels: monthKeys.map((k, i) => MONTHS[Number(k.slice(5, 7)) - 1] + (i === monthKeys.length - 1 ? " (en cours)" : "")),
    values: monthKeys.map((k) => sum(valid.filter((b) => b.date.startsWith(k)))),
  };
  const hours = Array.from(new Set(valid.map((b) => b.time.slice(0, 2)))).sort();
  const peaks = {
    labels: hours.map((h) => `${h}h`),
    offPeak: hours.map((h) => valid.filter((b) => b.time.startsWith(h) && b.discount > 0).length),
    peak: hours.map((h) => valid.filter((b) => b.time.startsWith(h) && b.discount === 0).length),
  };
  const pkgStats = p.packages.map((k) => {
    const m = valid.filter((b) => b.packageId === k.id);
    return { name: k.name, count: m.length, revenue: sum(m) };
  });

  // Répertoire clients
  const custMap = new Map<string, { name: string; phone: string; vehicle: string; visits: number; spent: number; lastDate: string }>();
  for (const b of all) {
    const cur = custMap.get(b.clientPhone) ?? { name: b.clientName, phone: formatPhone(b.clientPhone), vehicle: b.vehicleLabel, visits: 0, spent: 0, lastDate: b.date };
    cur.visits += 1;
    if (b.stage !== "cancelled") cur.spent += b.price;
    if (b.date > cur.lastDate) cur.lastDate = b.date;
    custMap.set(b.clientPhone, cur);
  }
  const customers = [...custMap.values()]
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate))
    .map((c) => ({ ...c, lastDateLabel: formatDayLabel(c.lastDate, today) }));

  const reviews = all
    .filter((b) => b.feedbackScore != null)
    .sort((a, b) => (b.feedbackAt?.getTime() ?? 0) - (a.feedbackAt?.getTime() ?? 0))
    .slice(0, 10)
    .map((b) => ({ clientName: b.clientName, serviceName: b.serviceName, score: b.feedbackScore!, comment: b.feedbackComment ?? "" }));

  // Réservations : 60 derniers jours + à venir
  const bookings = all.filter((b) => b.date >= addDays(today, -60)).map((b) => serializeBooking(b));

  return ok({
    today,
    provider: serializeProvider(p, todaySlots, { includeInactivePackages: true }),
    slotTemplates: p.slotTemplates,
    kpis: {
      todayRev,
      todayDelta,
      totalRev: sum(valid),
      totalBookings: all.length,
      activeQueue,
      occupancy,
      openSlotsToday: todaySlots.filter((s) => s.status === "open").length,
    },
    charts: { revenue7d, statusCounts, monthly, peaks },
    pkgStats,
    customers,
    reviews,
    bookings,
    activities: activities.map((a) => ({ id: a.id, actor: a.actor, text: a.text, type: a.type, time: formatRelative(a.createdAt) })),
  });
});
