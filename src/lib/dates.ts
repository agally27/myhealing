/**
 * Date helpers that respect the member's own timezone. A "day" in myhealing is
 * the member's local calendar day, so check-ins line up with their life rather
 * than the server's clock.
 */

const FALLBACK_TZ = "Europe/London";

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function safeTz(tz: string | null | undefined) {
  return tz && isValidTimeZone(tz) ? tz : FALLBACK_TZ;
}

/** ISO calendar date (YYYY-MM-DD) for `instant` in `tz`. */
export function localDateKey(instant: Date, tz: string | null | undefined): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz(tz),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Local hour (0–23) for `instant` in `tz`. */
export function localHour(instant: Date, tz: string | null | undefined): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz(tz),
    hour: "2-digit",
    hourCycle: "h23",
  }).format(instant);
  return Number.parseInt(hour, 10);
}

export type DayPart = "morning" | "afternoon" | "evening" | "night";

export function dayPartForHour(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

const GREETINGS: Record<DayPart, string> = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  night: "Rest well",
};

export function greeting(dayPart: DayPart, name?: string | null): string {
  const trimmed = name?.trim();
  return trimmed ? `${GREETINGS[dayPart]}, ${trimmed}` : GREETINGS[dayPart];
}

/** e.g. "Thursday 3 December" */
export function formatLongDate(instant: Date, tz: string | null | undefined): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz(tz),
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(instant);
}

/** Add whole days to an ISO date key (calendar arithmetic, DST-safe). */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** The `count` date keys ending at (and including) `endKey`, oldest first. */
export function lastNDays(endKey: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endKey, i - (count - 1)));
}

/** Short weekday label for an ISO date key, e.g. "Mon". */
export function weekdayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

function utcDate(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** e.g. "Thu 3 Dec 2026" for an ISO date key. */
export function formatDateKey(dateKey: string, options: { year?: boolean } = {}): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(options.year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(utcDate(dateKey));
}

/** e.g. "December 2026" for "2026-12". */
export function formatMonthKey(monthKey: string): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    utcDate(`${monthKey}-01`),
  );
}

/** Shift a "YYYY-MM" month key by whole months. */
export function addMonths(monthKey: string, months: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 7);
}

/** Weeks (Monday first) covering a month; days outside it are null. */
export function monthGrid(monthKey: string): (string | null)[][] {
  const first = `${monthKey}-01`;
  const lastDay = new Date(Date.UTC(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 0)).getUTCDate();
  const leading = (utcDate(first).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: lastDay }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** Inclusive date range covering a month. */
export function monthRange(monthKey: string): { from: string; to: string } {
  const weeks = monthGrid(monthKey)
    .flat()
    .filter((d): d is string => d !== null);
  return { from: weeks[0], to: weeks[weeks.length - 1] };
}
