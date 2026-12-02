import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireUser, type RouteCtx } from "@/lib/http";

const schema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });

/** Suspendre / réactiver un compte client (un compte suspendu ne peut plus se connecter ni réserver). */
export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  await requireUser("ADMIN");
  const { id } = await ctx.params;
  const { status } = await readJson(req, schema);
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u || u.role !== "CLIENT") throw new HttpError(404, "Client introuvable.");
  await prisma.user.update({ where: { id }, data: { status } });
  return ok({ ok: true });
});
