import { prisma } from "@/lib/db";
import { handler, ok } from "@/lib/http";
import { slotsFor } from "@/lib/domain";
import { serializeProvider } from "@/lib/providers";
import { isValidDate, todayLocal } from "@/lib/time";

/** Liste publique des prestataires avec leurs forfaits et créneaux du jour demandé. */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const d = url.searchParams.get("date");
  const date = isValidDate(d) ? d : todayLocal();

  const providers = await prisma.provider.findMany({
    where: { category: { active: true } },
    include: { category: true, packages: true },
    orderBy: { createdAt: "asc" },
  });
  const slots = await slotsFor(providers.map((p) => p.id), date);
  return ok({
    date,
    providers: providers.map((p) => serializeProvider(p, slots.get(p.id) ?? [])),
  });
});
