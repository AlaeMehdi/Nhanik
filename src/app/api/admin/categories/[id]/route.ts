import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireUser, type RouteCtx } from "@/lib/http";

const schema = z.object({
  commissionPct: z.number().int().min(0).max(30).optional(),
  active: z.boolean().optional(),
});

export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  await requireUser("ADMIN");
  const { id } = await ctx.params;
  const data = await readJson(req, schema);
  const cat = await prisma.category.findUnique({ where: { id } });
  if (!cat) throw new HttpError(404, "Catégorie introuvable.");
  const updated = await prisma.category.update({ where: { id }, data });
  return ok({ category: updated });
});
