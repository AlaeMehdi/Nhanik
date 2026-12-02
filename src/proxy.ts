import { NextResponse, type NextRequest } from "next/server";
import { HOME_BY_ROLE, SESSION_COOKIE, verifySession, type SessionRole } from "@/lib/session";

/** Vérification optimiste : redirige vers la connexion si la session ne correspond pas à l'espace demandé.
 *  Les routes API revérifient toujours le compte en base. */
const AREAS: { prefix: string; role: SessionRole; login: string }[] = [
  { prefix: "/espace-client", role: "CLIENT", login: "client" },
  { prefix: "/espace-pro", role: "PROVIDER", login: "provider" },
  { prefix: "/admin", role: "ADMIN", login: "admin" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (session?.role === area.role) return NextResponse.next();

  const url = request.nextUrl.clone();
  if (session) {
    url.pathname = HOME_BY_ROLE[session.role];
    url.search = "";
  } else {
    url.pathname = "/";
    url.search = `?login=${area.login}&next=${encodeURIComponent(pathname)}`;
  }
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/espace-client/:path*", "/espace-pro/:path*", "/admin/:path*"],
};
