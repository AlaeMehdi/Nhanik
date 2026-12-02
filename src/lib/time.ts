/* Dates & heures — tout est exprimé en heure locale du Maroc (Africa/Casablanca). */

export const TZ = "Africa/Casablanca";

const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

/** "YYYY-MM-DD" au Maroc pour un instant donné. */
export function localDate(d: Date = new Date()): string {
  return dateFmt.format(d);
}

/** "HH:MM" au Maroc pour un instant donné. */
export function localTime(d: Date = new Date()): string {
  return timeFmt.format(d);
}

export function todayLocal(): string {
  return localDate(new Date());
}

/** Ajoute n jours à une date "YYYY-MM-DD". */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Convertit une date + heure locales Maroc en instant UTC (gère le décalage, y compris pendant le Ramadan). */
export function zonedToUtc(date: string, time: string): Date {
  const guess = new Date(`${date}T${time}:00Z`);
  // Décalage du fuseau au moment "guess"
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(guess);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  const offsetMs = asUtc - guess.getTime();
  return new Date(guess.getTime() - offsetMs);
}

export function isValidDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function isValidTime(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

/** Libellé lisible : "Aujourd’hui", "Demain", ou "jeu. 04/12". */
export function formatDayLabel(date: string, today = todayLocal()): string {
  if (date === today) return "Aujourd’hui";
  if (date === addDays(today, 1)) return "Demain";
  if (date === addDays(today, -1)) return "Hier";
  const d = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(d);
}

export function formatDateFr(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatRelative(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = Math.round((Date.now() - date.getTime()) / 60000);
  if (diff < 1) return "À l’instant";
  if (diff < 60) return `Il y a ${diff} min`;
  const h = Math.round(diff / 60);
  if (h < 24) return `Il y a ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? "Hier" : `Il y a ${days} j`;
}
