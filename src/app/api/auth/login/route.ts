import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkPassword, createSession, normalizePhone } from "@/lib/auth";
import { handler, HttpError, ok, readJson } from "@/lib/http";
import { HOME_BY_ROLE } from "@/lib/session";

const schema = z.object({
  identifier: z.string().trim().min(3, "Téléphone ou email requis."),
  password: z.string().min(1, "Mot de passe requis."),
  role: z.enum(["CLIENT", "PROVIDER", "ADMIN"]).optional(),
});

const ROLE_NAMES = { CLIENT: "Client", PROVIDER: "Prestataire", ADMIN: "Administration" } as const;

export const POST = handler(async (req: Request) => {
  const { identifier, password, role } = await readJson(req, schema);
  const isEmail = identifier.includes("@");
  const user = await prisma.user.findUnique({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) },
  });
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Identifiants incorrects.");
  }
  if (user.status !== "ACTIVE") throw new HttpError(403, "Ce compte est suspendu. Contactez le support NHANIK.");
  if (role && user.role !== role) {
    throw new HttpError(403, `Ce compte n’est pas un compte ${ROLE_NAMES[role]} (profil ${ROLE_NAMES[user.role]}).`);
  }
  await createSession(user.id, user.role);
  return ok({ ok: true, role: user.role, redirect: HOME_BY_ROLE[user.role], name: user.name });
});
