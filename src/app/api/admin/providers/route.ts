import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { serializeProvider } from "@/lib/providers";

export const GET = handler(async () => {
  await requireUser("ADMIN");
  const [providers, counts] = await Promise.all([
    prisma.provider.findMany({
      include: { category: true, packages: true, owner: { select: { name: true, email: true, phone: true } } },
      orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
    }),
    prisma.booking.groupBy({ by: ["providerId"], _count: { _all: true } }),
  ]);
  const countMap = new Map(counts.map((c) => [c.providerId, c._count._all]));
  return ok({
    providers: providers.map((p) => ({
      ...serializeProvider(p),
      owner: p.owner,
      bookingsCount: countMap.get(p.id) ?? 0,
    })),
  });
});
