import { addDays } from "@/lib/dates";

type Option<T extends string = string> = { value: T; label: string };

export const challengeThemes = [
  { value: "nature", label: "Nature" },
  { value: "digital-detox", label: "Digital detox" },
  { value: "movement", label: "Movement" },
  { value: "mindfulness", label: "Mindfulness" },
  { value: "sleep", label: "Sleep" },
  { value: "nourish", label: "Nourish" },
  { value: "connection", label: "Connection" },
  { value: "gratitude", label: "Gratitude" },
] as const satisfies readonly Option[];
export type ChallengeTheme = (typeof challengeThemes)[number]["value"];

export const natureSettings = [
  { value: "park", label: "Park" },
  { value: "woodland", label: "Woodland" },
  { value: "garden", label: "Garden" },
  { value: "waterside", label: "River, canal or lake" },
  { value: "coast", label: "Coast" },
  { value: "countryside", label: "Countryside" },
  { value: "hills", label: "Hills" },
  { value: "green-street", label: "Tree-lined street" },
  { value: "other", label: "Somewhere else" },
] as const satisfies readonly Option[];

export const natureActivities = [
  { value: "walk", label: "Walking" },
  { value: "sit", label: "Sitting" },
  { value: "exercise", label: "Exercise" },
  { value: "gardening", label: "Gardening" },
  { value: "play", label: "Playing" },
  { value: "other", label: "Something else" },
] as const satisfies readonly Option[];

export const natureFeelings = [
  { value: "calmer", label: "Calmer" },
  { value: "brighter", label: "Brighter" },
  { value: "same", label: "About the same" },
  { value: "tired", label: "Tired" },
] as const satisfies readonly Option[];

export const detoxKinds = [
  { value: "phone-free", label: "Phone-free" },
  { value: "social-free", label: "No social media" },
  { value: "screen-free", label: "Screen-free" },
  { value: "notifications-off", label: "Notifications off" },
] as const satisfies readonly Option[];

export const detoxFelt = [
  { value: "easier", label: "Easier than expected" },
  { value: "mixed", label: "Mixed" },
  { value: "harder", label: "Harder than expected" },
] as const satisfies readonly Option[];

export const values = <T extends string>(options: readonly Option<T>[]) => options.map((o) => o.value) as [T, ...T[]];

export function labelOf(options: readonly Option[], value: string | null | undefined) {
  return options.find((o) => o.value === value)?.label ?? value ?? "";
}

/**
 * About two hours a week in nature is associated with better reported health
 * and wellbeing (White et al., Scientific Reports, 2019, ~20,000 people in England).
 */
export const NATURE_WEEKLY_MINUTES = 120;
export const NATURE_EVIDENCE = {
  citation:
    "White MP et al. Spending at least 120 minutes a week in nature is associated with good health and wellbeing. Scientific Reports 9, 7730 (2019).",
  url: "https://doi.org/10.1038/s41598-019-44097-3",
};

/** Minutes logged in the 7 days ending today (inclusive). */
export function weeklyMinutes(entries: { occurred_on: string; minutes: number }[], today: string) {
  const from = addDays(today, -6);
  return entries.filter((e) => e.occurred_on >= from && e.occurred_on <= today).reduce((n, e) => n + e.minutes, 0);
}

export function formatMinutes(total: number) {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * Progress through a challenge. Days can be done in any order and a gap never
 * resets anything; "next" is simply the first day not yet done.
 */
export function challengeProgress(durationDays: number, doneDays: number[]) {
  const done = new Set(doneDays.filter((d) => d >= 1 && d <= durationDays));
  let next: number | null = null;
  for (let d = 1; d <= durationDays; d++) {
    if (!done.has(d)) {
      next = d;
      break;
    }
  }
  return { done: done.size, total: durationDays, next, complete: done.size === durationDays };
}
