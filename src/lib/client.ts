/* Utilitaires côté navigateur : appels API, constantes d'affichage, export CSV. */

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init?: Omit<RequestInit, "body"> & { body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* réponse vide */
  }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error || `Erreur ${res.status}`;
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export const IMG_MAP: Record<string, string> = {
  lavage: "/assets/svc-lavage.jpg",
  garage: "/assets/svc-garage.jpg",
  visite: "/assets/svc-visite.jpg",
  plaques: "/assets/svc-plaques.jpg",
};

export const STAGES = ["confirmed", "checked_in", "in_progress", "ready", "completed", "cancelled"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_BADGES: Record<Stage, [string, string]> = {
  confirmed: ["Confirmé", "badge-navy"],
  checked_in: ["Véhicule arrivé", "badge-gold"],
  in_progress: ["En cours", "badge-amber"],
  ready: ["Véhicule prêt", "badge-success"],
  completed: ["Terminé", "badge-success"],
  cancelled: ["Annulé", "badge-danger"],
};

export const NEXT_STAGE: Partial<Record<Stage, { next: Stage; label: string; cls: string }>> = {
  confirmed: { next: "checked_in", label: "Réceptionner", cls: "btn-secondary" },
  checked_in: { next: "in_progress", label: "Démarrer", cls: "btn-gold" },
  in_progress: { next: "ready", label: "Marquer Prêt", cls: "btn-gold" },
  ready: { next: "completed", label: "Clôturer", cls: "btn-primary" },
};

export function discounted(price: number, discount: number) {
  return discount ? Math.round(price * (1 - discount / 100)) : price;
}

export function todayLocalClient(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function addDaysClient(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function dayLabel(date: string, today = todayLocalClient()): string {
  if (date === today) return "Aujourd’hui";
  if (date === addDaysClient(today, 1)) return "Demain";
  const d = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(d);
}

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* Types partagés avec l'API */
export type SlotDTO = {
  id: string;
  date: string;
  time: string;
  discount: number;
  offPeak: boolean;
  status: "open" | "closed" | "full" | "past";
  booked: number;
  capacity: number;
  remaining: number;
};

export type PackageDTO = { id: string; name: string; duration: number; price: number; capacity: number; active: boolean };

export type ProviderDTO = {
  id: string;
  name: string;
  type: string;
  typeLabel: string;
  city: string;
  district: string;
  address: string;
  hours: string;
  equipment: string;
  capacity: number;
  waitGuaranteeMin: number;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  coords: { x: number; y: number };
  settings: { autoConfirm: boolean; whatsappAlerts: boolean; offPeakDiscountEnabled: boolean; bufferMin: number };
  legal: {
    rc: string;
    ice: string;
    patente: string;
    agrement: string;
    insurance: string;
    inspectedAt: string;
    certs: { title: string; ref: string; status: string }[];
  };
  minPrice: number;
  packages: PackageDTO[];
  slots: SlotDTO[];
  openSlots: number;
};

export type BookingDTO = {
  id: string;
  ref: string;
  clientId: string | null;
  providerId: string;
  providerName: string;
  providerCity: string;
  providerType: string;
  serviceName: string;
  date: string;
  dateLabel: string;
  time: string;
  basePrice: number;
  discount: number;
  price: number;
  duration: number;
  stage: Stage;
  note: string;
  clientName: string;
  clientPhone: string;
  vehicleLabel: string;
  feedback: { score: number; comment: string } | null;
  createdAt: string;
};

export type Vehicle = { id: string; brand: string; plate: string; year: string | null; km: string | null; isPrimary: boolean };

export type Me = {
  id: string;
  role: "CLIENT" | "PROVIDER" | "ADMIN";
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  providerId: string | null;
  vehicles: Vehicle[];
};

export const HOME_BY_ROLE = { CLIENT: "/espace-client", PROVIDER: "/espace-pro", ADMIN: "/admin" } as const;
