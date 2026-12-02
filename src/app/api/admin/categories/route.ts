import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";

export const GET = handler(async () => {
  await requireUser("ADMIN");
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { providers: true } } },
  });
  return ok({ categories: categories.map(({ _count, ...c }) => ({ ...c, providersCount: _count.providers })) });
});
