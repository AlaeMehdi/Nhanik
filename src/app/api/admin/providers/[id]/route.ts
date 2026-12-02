import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, ok, readJson, requireUser, type RouteCtx } from "@/lib/http";
import { logActivity } from "@/lib/domain";
import type { Cert } from "@/lib/providers";

const schema = z.object({ action: z.enum(["approve", "revoke"]) });

/** Décision de vérification RC / ICE / NARSA. */
export const POST = handler(async (req: Request, ctx: RouteCtx<{ id: string }>) => {
  await requireUser("ADMIN");
  const { id } = await ctx.params;
  const { action } = await readJson(req, schema);
  const p = await prisma.provider.findUnique({ where: { id } });
  if (!p) throw new HttpError(404, "Prestataire introuvable.");

  const approve = action === "approve";
  const certs = ((Array.isArray(p.certs) ? p.certs : []) as Cert[]).map((c) =>
    approve && c.status === "En attente" ? { ...c, status: "Conforme" } : c,
  );
  await prisma.provider.update({
    where: { id },
    data: {
      verificationStatus: approve ? "VERIFIED" : "PENDING",
      ...(approve ? { inspectedAt: new Date(), certs } : {}),
      ...(approve && p.agrement.startsWith("Dossier déposé") ? { agrement: "Charte Qualité NHANIK · Audit validé" } : {}),
    },
  });
  await logActivity("Admin NHANIK", `${p.name} ${approve ? "approuvé et vérifié" : "suspendu"} dans le réseau.`, "verify", p.id);
  return ok({ ok: true });
});
