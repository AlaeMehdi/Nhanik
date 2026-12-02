import { prisma } from "@/lib/db";
import { handler, HttpError, ok, requireUser, type RouteCtx } from "@/lib/http";

export const DELETE = handler(async (_req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireUser("CLIENT");
  const { id } = await ctx.params;
  const v = await prisma.vehicle.findUnique({ where: { id } });
  if (!v || v.userId !== user.id) throw new HttpError(404, "Véhicule introuvable.");
  if (v.isPrimary) throw new HttpError(409, "Le véhicule principal ne peut pas être supprimé.");
  await prisma.vehicle.delete({ where: { id } });
  return ok({ ok: true });
});

/** Définit ce véhicule comme principal. */
export const PATCH = handler(async (_req: Request, ctx: RouteCtx<{ id: string }>) => {
  const user = await requireUser("CLIENT");
  const { id } = await ctx.params;
  const v = await prisma.vehicle.findUnique({ where: { id } });
  if (!v || v.userId !== user.id) throw new HttpError(404, "Véhicule introuvable.");
  await prisma.$transaction([
    prisma.vehicle.updateMany({ where: { userId: user.id }, data: { isPrimary: false } }),
    prisma.vehicle.update({ where: { id }, data: { isPrimary: true } }),
  ]);
  return ok({ ok: true });
});
