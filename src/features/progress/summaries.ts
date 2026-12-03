/**
 * Pure, explainable summaries for the mood and progress pages. Language is
 * reflective and non-clinical: we describe what the member logged, never
 * what it "means" medically.
 */
import { scaleLabel } from "@/features/checkins/scales";

export const RANGES = { week: 7, month: 30, quarter: 90 } as const;
export type RangeKey = keyof typeof RANGES;

export function parseRange(value: unknown, allowed: readonly RangeKey[] = ["week", "month"]): RangeKey {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as RangeKey) : allowed[0];
}

export type CheckinRow = { checkin_date: string; mood: number; energy: number; stress: number };

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function summariseCheckins(rows: CheckinRow[], days: number) {
  const sorted = [...rows].sort((a, b) => a.checkin_date.localeCompare(b.checkin_date));
  const avgMood = mean(sorted.map((r) => r.mood));
  const avgEnergy = mean(sorted.map((r) => r.energy));
  const avgStress = mean(sorted.map((r) => r.stress));
  const observations: string[] = [];

  if (sorted.length === 0) return { logged: 0, avgMood, avgEnergy, avgStress, observations };

  observations.push(`You checked in on ${sorted.length} of the last ${days} days.`);
  if (sorted.length >= 6) {
    const half = Math.floor(sorted.length / 2);
    const early = mean(sorted.slice(0, half).map((r) => r.mood))!;
    const late = mean(sorted.slice(-half).map((r) => r.mood))!;
    if (late - early >= 0.75) observations.push("Your mood has been a little brighter more recently.");
    else if (early - late >= 0.75)
      observations.push("Your mood has dipped a little more recently. Be gentle with yourself.");
    else observations.push("Your mood has been fairly steady across this period.");
  }
  const highStress = sorted.filter((r) => r.stress >= 4).length;
  if (sorted.length >= 4 && highStress / sorted.length >= 0.5)
    observations.push(
      `Stress felt high on ${highStress} of the days you checked in. Calming practices may help, and support is always available.`,
    );
  return { logged: sorted.length, avgMood, avgEnergy, avgStress, observations };
}

export function averageLabel(key: "mood" | "energy" | "stress", value: number | null) {
  return value === null ? "—" : (scaleLabel(key, Math.round(value)) ?? "—");
}

export type CompletionRow = { completed_on: string; category: string; duration_minutes: number | null };

export function summariseActivity(rows: CompletionRow[], dates: string[]) {
  const perDay = new Map<string, number>(dates.map((d) => [d, 0]));
  const perCategory = new Map<string, number>();
  let minutes = 0;
  for (const r of rows) {
    if (!perDay.has(r.completed_on)) continue;
    perDay.set(r.completed_on, perDay.get(r.completed_on)! + 1);
    perCategory.set(r.category, (perCategory.get(r.category) ?? 0) + 1);
    minutes += r.duration_minutes ?? 0;
  }
  const activeDays = [...perDay.values()].filter((n) => n > 0).length;
  const total = [...perDay.values()].reduce((a, b) => a + b, 0);
  const categories = [...perCategory.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { perDay: dates.map((d) => perDay.get(d)!), total, minutes, activeDays, categories };
}

/** Longest run of consecutive dates (ending today or yesterday) present in `dates`. */
export function currentStreak(dates: Iterable<string>, today: string, addDays: (d: string, n: number) => string) {
  const set = new Set(dates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
