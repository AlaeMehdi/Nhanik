import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, ok, readJson } from "@/lib/http";
import { emailSchema, nameSchema, phoneSchema } from "@/lib/validation";

const schema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: z.union([emailSchema, z.literal("")]).optional().transform((v) => v || null),
  subject: z.enum(["partenariat", "support", "reclamation", "academique"]),
  message: z.string().trim().min(10, "Message trop court (10 caractères minimum).").max(3000),
});

export const POST = handler(async (req: Request) => {
  const data = await readJson(req, schema);
  const msg = await prisma.contactMessage.create({ data });
  return ok({ ok: true, id: msg.id }, { status: 201 });
});
