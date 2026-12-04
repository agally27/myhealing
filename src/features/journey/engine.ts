/**
 * Rule-based daily journey planner. Pure and deterministic so it can be unit
 * tested and explained: every suggestion carries a human-readable reason.
 * (The AI companion in Phase 3 can propose plans too, but this engine is the
 * always-available, consent-free baseline.)
 */
import type { GoalCategory } from "@/features/preferences/options";
import type { ActivityCategory, BestTime, Energy } from "./catalogue";

export type PlannerActivity = {
  id: string;
  slug: string;
  title: string;
  category: ActivityCategory;
  duration_minutes: number;
  energy_required: Energy;
  best_time: BestTime;
};

export type PlannerInput = {
  activities: PlannerActivity[];
  date: string;
  localHour: number;
  dailyMinutes: number | null;
  preferredTime: string | null;
  interests: string[];
  preferredActivities: string[];
  goals: { title: string; category: GoalCategory | string }[];
  checkin: { energy: number; stress: number; sleep_quality: number | null } | null;
  /** Activity ids completed in the last 3 days. */
  recentlyCompleted: string[];
  /** Activity ids skipped in the last 7 days. */
  recentlySkipped: string[];
  /** Activity ids already on today's plan (never suggested twice). */
  alreadyPlanned?: string[];
  maxItems?: number;
};

export type PlannedSuggestion = { activity: PlannerActivity; score: number; reason: string };

export const DEFAULT_DAILY_MINUTES = 15;

const goalToCategories: Record<string, ActivityCategory[]> = {
  sleep: ["relaxation", "breathing", "meditation"],
  stress: ["breathing", "meditation", "relaxation", "nature"],
  movement: ["movement", "yoga"],
  nutrition: ["nutrition", "hydration"],
  mindfulness: ["meditation", "breathing", "nature"],
  emotional: ["journaling", "growth", "meditation"],
  energy: ["movement", "nature", "hydration"],
  growth: ["growth", "journaling"],
};

const interestToCategories: Record<string, ActivityCategory[]> = {
  breathing: ["breathing"],
  meditation: ["meditation"],
  yoga: ["yoga"],
  sleep: ["relaxation"],
  nutrition: ["nutrition"],
  "gut-health": ["nutrition"],
  journaling: ["journaling"],
  nature: ["nature"],
  sound: ["relaxation"],
  "personal-growth": ["growth"],
  affirmations: ["growth"],
  // preferred activities
  walking: ["movement", "nature"],
  stretching: ["movement", "yoga"],
  cooking: ["nutrition"],
  reading: ["relaxation"],
};

const interestLabels: Record<ActivityCategory, string> = {
  breathing: "breathwork",
  meditation: "meditation",
  yoga: "yoga",
  movement: "movement",
  journaling: "journaling",
  nutrition: "nutrition",
  hydration: "hydration",
  nature: "time in nature",
  relaxation: "relaxation",
  growth: "personal growth",
};

const calming: ActivityCategory[] = ["breathing", "meditation", "relaxation"];

export function dayPartForPlanning(hour: number): Exclude<BestTime, "any"> {
  if (hour < 12) return "morning";
  if (hour < 17) return "midday";
  return "evening";
}

/** Small stable hash so ties break the same way all day, but vary by date. */
function stableHash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 2 ** 32;
}

export function scoreActivity(activity: PlannerActivity, input: PlannerInput): { score: number; reason: string } {
  const reasons: { weight: number; text: string }[] = [];
  let score = 1;

  const goal = input.goals.find((g) => goalToCategories[g.category]?.includes(activity.category));
  if (goal) {
    score += 3;
    reasons.push({ weight: 3, text: `Supports your goal: ${goal.title}` });
  }

  const interestCats = new Set(
    [...input.interests, ...input.preferredActivities].flatMap((i) => interestToCategories[i] ?? []),
  );
  if (interestCats.has(activity.category)) {
    score += 2;
    reasons.push({ weight: 2, text: `You said you enjoy ${interestLabels[activity.category]}` });
  }

  const c = input.checkin;
  if (c) {
    if (c.energy <= 2) {
      const delta = { low: 1, medium: -1, high: -4 }[activity.energy_required];
      score += delta;
      if (delta > 0) reasons.push({ weight: 1.5, text: "Gentle enough for a lower-energy day" });
    } else if (c.energy >= 4 && activity.energy_required !== "low") {
      score += 1;
      reasons.push({ weight: 1, text: "A good match for your energy today" });
    }
    if (c.stress >= 4 && calming.includes(activity.category)) {
      score += 3;
      reasons.push({ weight: 3.5, text: "To help you unwind on a stressful day" });
    }
    if (c.sleep_quality !== null && c.sleep_quality <= 2) {
      if (activity.energy_required === "high") score -= 2;
      if (calming.includes(activity.category)) {
        score += 1;
        reasons.push({ weight: 1.2, text: "Restful, after a poor night's sleep" });
      }
    }
  }

  const part = dayPartForPlanning(input.localHour);
  if (activity.best_time === part) {
    score += 2;
    reasons.push({ weight: 0.8, text: `Suits the ${part === "midday" ? "middle of the day" : part}` });
  } else if (activity.best_time === "any") {
    score += 0.5;
  } else {
    score -= 1;
  }
  if (input.preferredTime && input.preferredTime === activity.best_time) score += 1;

  if (input.recentlyCompleted.includes(activity.id)) score -= 1;
  if (input.recentlySkipped.includes(activity.id)) score -= 2;

  reasons.sort((a, b) => b.weight - a.weight);
  return { score, reason: reasons[0]?.text ?? "A gentle practice for today" };
}

export function planningBudget(input: Pick<PlannerInput, "dailyMinutes">) {
  return input.dailyMinutes && input.dailyMinutes > 0 ? input.dailyMinutes : DEFAULT_DAILY_MINUTES;
}

/** Every eligible activity, best first (deterministic tiebreak per day). */
export function rankActivities(input: PlannerInput): PlannedSuggestion[] {
  const excluded = new Set(input.alreadyPlanned ?? []);
  return input.activities
    .filter((a) => !excluded.has(a.id))
    .map((activity) => ({ activity, ...scoreActivity(activity, input), tie: stableHash(input.date + activity.slug) }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie)
    .map(({ activity, score, reason }) => ({ activity, score, reason }));
}

/**
 * Choose a small, varied plan: highest scores first, one activity per
 * category, within the member's daily time budget.
 */
export function planDay(input: PlannerInput): PlannedSuggestion[] {
  const budget = planningBudget(input);
  const maxItems = input.maxItems ?? 4;
  const ranked = rankActivities(input);

  const chosen: PlannedSuggestion[] = [];
  const usedCategories = new Set<string>();
  let minutes = 0;
  for (const candidate of ranked) {
    if (chosen.length >= maxItems) break;
    if (usedCategories.has(candidate.activity.category)) continue;
    if (minutes + candidate.activity.duration_minutes > budget) continue;
    chosen.push({ activity: candidate.activity, score: candidate.score, reason: candidate.reason });
    usedCategories.add(candidate.activity.category);
    minutes += candidate.activity.duration_minutes;
  }

  // Always offer at least one small thing, even on a tight budget.
  if (chosen.length === 0 && ranked.length > 0) {
    const shortest = [...ranked].sort(
      (a, b) => a.activity.duration_minutes - b.activity.duration_minutes || b.score - a.score,
    )[0];
    chosen.push({ activity: shortest.activity, score: shortest.score, reason: shortest.reason });
  }
  return chosen;
}
