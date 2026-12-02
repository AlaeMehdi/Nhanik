import "server-only";
import { z } from "zod";
import { getCurrentUser, type CurrentUser } from "./auth";
import type { SessionRole } from "./session";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function ok(data: unknown, init?: ResponseInit) {
  return Response.json(data, init);
}

export function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Enveloppe une route : transforme les erreurs en réponses JSON propres. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message);
      if (e instanceof z.ZodError) {
        const first = e.issues[0];
        return fail(400, first?.message || "Données invalides.");
      }
      console.error(e);
      return fail(500, "Erreur serveur inattendue.");
    }
  };
}

export async function requireUser(...roles: SessionRole[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Veuillez vous connecter.");
  if (roles.length && !roles.includes(user.role)) throw new HttpError(403, "Accès refusé pour ce profil.");
  return user;
}

export async function requireProvider(): Promise<CurrentUser & { providerId: string }> {
  const user = await requireUser("PROVIDER");
  if (!user.providerId) throw new HttpError(403, "Aucun établissement rattaché à ce compte.");
  return user as CurrentUser & { providerId: string };
}

export async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Corps de requête JSON invalide.");
  }
  return schema.parse(body);
}

export type RouteCtx<P extends Record<string, string>> = { params: Promise<P> };
