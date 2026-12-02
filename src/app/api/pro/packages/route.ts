import { prisma } from "@/lib/db";
import { handler, ok, readJson, requireProvider } from "@/lib/http";
import { packageSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  const user = await requireProvider();
  const data = await readJson(req, packageSchema);
  const count = await prisma.package.count({ where: { providerId: user.providerId } });
  const pkg = await prisma.package.create({
    data: { ...data, capacity: data.capacity ?? 2, providerId: user.providerId, sortOrder: count },
  });
  return ok({ package: pkg }, { status: 201 });
});
