import { api } from "./client";

/** Mode démo : affiche les accès rapides aux comptes de démonstration (désactiver en production). */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

const DEMO_ACCOUNTS = {
  client: { identifier: "06 61 48 20 19", role: "CLIENT", label: "Karim (Client)" },
  provider: { identifier: "direction@autocleanatlas.ma", role: "PROVIDER", label: "Auto Clean Atlas (Pro)" },
  admin: { identifier: "admin@nhanik.ma", role: "ADMIN", label: "Admin NHANIK" },
} as const;

export const DEMO_PASSWORD = "nhanik2026";

export async function demoLogin(role: keyof typeof DEMO_ACCOUNTS): Promise<string> {
  const acc = DEMO_ACCOUNTS[role];
  const res = await api<{ redirect: string }>("/api/auth/login", {
    method: "POST",
    body: { identifier: acc.identifier, password: DEMO_PASSWORD, role: acc.role },
  });
  return res.redirect;
}

export { DEMO_ACCOUNTS };
