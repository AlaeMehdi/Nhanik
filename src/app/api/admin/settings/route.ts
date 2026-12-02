import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, ok, readJson, requireUser } from "@/lib/http";
import { getSettings } from "@/lib/domain";

const schema = z.object({
  maxWaitMinutes: z.number().int().min(5).max(30),
  activeCities: z.array(z.string().trim().min(2).max(40)).max(30),
  requireRcIceVerification: z.boolean(),
  allowGuestBooking: z.boolean(),
  whatsappDispatch: z.boolean(),
});

export const GET = handler(async () => {
  await requireUser("ADMIN");
  return ok({ settings: await getSettings() });
});

export const PATCH = handler(async (req: Request) => {
  await requireUser("ADMIN");
  const data = await readJson(req, schema);
  const settings = await prisma.platformSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  return ok({ settings });
});
