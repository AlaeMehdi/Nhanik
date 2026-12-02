import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireUser, type RouteCtx } from "@/lib/http";

export const PATCH = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  await requireUser("ADMIN");
  const { id } = await ctx.params;
  const { handled } = await readJson(req, z.object({ handled: z.boolean() }));
  const m = await prisma.contactMessage.findUnique({ where: { id } });
  if (!m) throw new HttpError(404, "Message introuvable.");
  await prisma.contactMessage.update({ where: { id }, data: { handled } });
  return ok({ ok: true });
});
