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
