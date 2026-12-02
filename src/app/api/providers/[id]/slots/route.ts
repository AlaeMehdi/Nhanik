import { handler, HttpError, ok, type RouteCtx } from "@/lib/http";
import { slotsFor } from "@/lib/domain";
import { isValidDate, todayLocal } from "@/lib/time";

export const GET = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  const { id } = await ctx.params;
  const d = new URL(req.url).searchParams.get("date");
  if (d && !isValidDate(d)) throw new HttpError(400, "Date invalide.");
  const date = d ?? todayLocal();
  const slots = await slotsFor([id], date);
  return ok({ date, slots: slots.get(id) ?? [] });
});
