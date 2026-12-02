import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/http";
import { formatPhone } from "@/lib/auth";
import { formatRelative } from "@/lib/time";

export const GET = handler(async () => {
  await requireUser("ADMIN");
  const messages = await prisma.contactMessage.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 200 });
  return ok({
    messages: messages.map((m) => ({ ...m, phone: formatPhone(m.phone), createdAt: formatRelative(m.createdAt) })),
  });
});
