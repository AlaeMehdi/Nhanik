import "server-only";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type SessionRole } from "./session";

export type CurrentUser = {
  id: string;
  role: SessionRole;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  providerId: string | null;
};

export async function hashPassword(pwd: string) {
  return bcrypt.hash(pwd, 10);
}

export async function checkPassword(pwd: string, hash: string) {
  return bcrypt.compare(pwd, hash);
}

/** Normalise un téléphone marocain : "06 61 48 20 19" / "+212661482019" → "0661482019". */
export function normalizePhone(raw: string): string {
  let p = raw.replace(/[^\d+]/g, "");
  if (p.startsWith("+212")) p = "0" + p.slice(4);
  else if (p.startsWith("00212")) p = "0" + p.slice(5);
  else if (p.startsWith("212") && p.length === 12) p = "0" + p.slice(3);
  return p;
}

export function formatPhone(p: string | null | undefined): string {
  if (!p) return "";
  return p.length === 10 ? p.replace(/(\d{2})(?=\d)/g, "$1 ").trim() : p;
}

export async function createSession(userId: string, role: SessionRole) {
  const token = await signSession({ sub: userId, role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Utilisateur connecté (vérifié en base : un compte suspendu n'a plus de session valide). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { provider: { select: { id: true } } },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: formatPhone(user.phone),
    city: user.city,
    providerId: user.provider?.id ?? null,
  };
}
