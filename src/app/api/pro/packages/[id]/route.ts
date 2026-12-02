import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireProvider, type RouteCtx } from "@/lib/http";
import { packageSchema } from "@/lib/validation";

const schema = packageSchema.partial().extend({ active: z.boolean().optional() });

export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireProvider();
  const { id } = await ctx.params;
  const data = await readJson(req, schema);
  const pkg = await prisma.package.findUnique({ where: { id } });
  if (!pkg || pkg.providerId !== user.providerId) throw new HttpError(404, "Forfait introuvable.");
  const updated = await prisma.package.update({ where: { id }, data });
  return ok({ package: updated });
});
