import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, ok, readJson, requireProvider } from "@/lib/http";
import { isValidTime } from "@/lib/time";

const schema = z.object({
  // Identité & dossier légal
  name: z.string().trim().min(2).max(100).optional(),
  address: z.string().trim().min(4).max(160).optional(),
  rc: z.string().trim().min(3).max(80).optional(),
  ice: z.string().trim().regex(/^\d{15}$/, "L’ICE doit comporter exactement 15 chiffres.").optional(),
  patente: z.string().trim().max(80).optional(),
  agrement: z.string().trim().max(160).optional(),
  insurance: z.string().trim().max(160).optional(),
  equipment: z.string().trim().max(200).optional(),
  // Paramètres d'exploitation
  hours: z.string().trim().max(60).optional(),
  capacity: z.number().int().min(1).max(50).optional(),
  bufferMin: z.number().int().min(0).max(120).optional(),
  autoConfirm: z.boolean().optional(),
  whatsappAlerts: z.boolean().optional(),
  offPeakDiscountEnabled: z.boolean().optional(),
  // Modèle de journée (créneaux générés automatiquement pour les jours à venir)
  slotTemplates: z
    .array(z.object({ time: z.string().refine(isValidTime, "Heure invalide."), discount: z.number().int().min(0).max(50) }))
    .max(40)
    .optional(),
});

export const PATCH = handler(async (req: Request) => {
  const user = await requireProvider();
  const data = await readJson(req, schema);
  if (data.slotTemplates) {
    const seen = new Set<string>();
    data.slotTemplates = data.slotTemplates
      .filter((t) => (seen.has(t.time) ? false : (seen.add(t.time), true)))
      .sort((a, b) => a.time.localeCompare(b.time));
  }
  await prisma.provider.update({ where: { id: user.providerId }, data });
  return ok({ ok: true });
});
