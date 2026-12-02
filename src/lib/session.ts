/* Jeton de session signé (JWT HS256). Sans dépendance à la base : utilisable dans le proxy. */
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "nhanik_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 jours

export type SessionRole = "CLIENT" | "PROVIDER" | "ADMIN";
export type SessionPayload = { sub: string; role: SessionRole };

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET manquant ou trop court (32 caractères minimum).");
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const role = payload.role as SessionRole;
    if (!payload.sub || !["CLIENT", "PROVIDER", "ADMIN"].includes(role)) return null;
    return { sub: payload.sub, role };
  } catch {
    return null;
  }
}

export const HOME_BY_ROLE: Record<SessionRole, string> = {
  CLIENT: "/espace-client",
  PROVIDER: "/espace-pro",
  ADMIN: "/admin",
};
