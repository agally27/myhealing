import { describe, expect, it } from "vitest";
import {
  DEFAULT_DAILY_MINUTES,
  planDay,
  scoreActivity,
  type PlannerActivity,
  type PlannerInput,
} from "@/features/journey/engine";

const act = (over: Partial<PlannerActivity> & { slug: string }): PlannerActivity => ({
  id: over.slug,
  title: over.slug,
  category: "breathing",
  duration_minutes: 5,
  energy_required: "low",
  best_time: "any",
  ...over,
});

const catalogue: PlannerActivity[] = [
  act({ slug: "box-breathing", category: "breathing", duration_minutes: 4 }),
  act({ slug: "body-scan", category: "meditation", duration_minutes: 10, best_time: "evening" }),
  act({
    slug: "brisk-walk",
    category: "movement",
    duration_minutes: 15,
    energy_required: "medium",
    best_time: "midday",
  }),
  act({ slug: "hiit", category: "movement", duration_minutes: 10, energy_required: "high", best_time: "morning" }),
  act({ slug: "three-good-things", category: "journaling", duration_minutes: 5, best_time: "evening" }),
  act({ slug: "glass-of-water", category: "hydration", duration_minutes: 2 }),
  act({ slug: "yoga-flow", category: "yoga", duration_minutes: 15, energy_required: "medium", best_time: "morning" }),
];

const base: PlannerInput = {
  activities: catalogue,
  date: "2026-12-03",
  localHour: 9,
  dailyMinutes: 20,
  preferredTime: null,
  interests: [],
  preferredActivities: [],
  goals: [],
  checkin: null,
  recentlyCompleted: [],
  recentlySkipped: [],
};

const total = (plan: ReturnType<typeof planDay>) => plan.reduce((m, p) => m + p.activity.duration_minutes, 0);

describe("journey engine", () => {
  it("stays within the daily time budget and uses each category once", () => {
    const plan = planDay(base);
    expect(plan.length).toBeGreaterThan(0);
    expect(total(plan)).toBeLessThanOrEqual(20);
    const cats = plan.map((p) => p.activity.category);
    expect(new Set(cats).size).toBe(cats.length);
  });

  it("falls back to the default budget and caps the number of items", () => {
    const plan = planDay({ ...base, dailyMinutes: null, maxItems: 2 });
    expect(plan.length).toBeLessThanOrEqual(2);
    expect(total(plan)).toBeLessThanOrEqual(DEFAULT_DAILY_MINUTES);
  });

  it("always offers one small thing even when nothing fits the budget", () => {
    const plan = planDay({ ...base, dailyMinutes: 1 });
    expect(plan).toHaveLength(1);
    expect(plan[0].activity.slug).toBe("glass-of-water");
  });

  it("is deterministic for the same day", () => {
    expect(planDay(base).map((p) => p.activity.slug)).toEqual(planDay(base).map((p) => p.activity.slug));
  });

  it("prefers activities that support the member's goals and explains why", () => {
    const plan = planDay({
      ...base,
      goals: [{ title: "Move my body more gently", category: "movement" }],
      dailyMinutes: 30,
    });
    const walk = plan.find((p) => p.activity.category === "movement");
    expect(walk).toBeDefined();
    expect(walk!.reason).toBe("Supports your goal: Move my body more gently");
  });

  it("steers away from high-energy activities on a low-energy day", () => {
    const low = scoreActivity(catalogue[3], { ...base, checkin: { energy: 1, stress: 2, sleep_quality: 3 } });
    const normal = scoreActivity(catalogue[3], base);
    expect(low.score).toBeLessThan(normal.score);
  });

  it("suggests calming practices on a stressful day", () => {
    const plan = planDay({ ...base, localHour: 20, checkin: { energy: 3, stress: 5, sleep_quality: null } });
    expect(["breathing", "meditation", "relaxation"]).toContain(plan[0].activity.category);
    expect(plan[0].reason).toBe("To help you unwind on a stressful day");
  });

  it("matches interests, including preferred activities", () => {
    const { reason } = scoreActivity(catalogue[2], { ...base, preferredActivities: ["walking"] });
    expect(reason).toBe("You said you enjoy movement");
  });

  it("de-prioritises recently skipped activities and never repeats today's plan", () => {
    const skipped = scoreActivity(catalogue[0], { ...base, recentlySkipped: ["box-breathing"] });
    expect(skipped.score).toBeLessThan(scoreActivity(catalogue[0], base).score);
    const plan = planDay({ ...base, alreadyPlanned: ["box-breathing", "glass-of-water"] });
    expect(plan.map((p) => p.activity.id)).not.toContain("box-breathing");
    expect(plan.map((p) => p.activity.id)).not.toContain("glass-of-water");
  });

  it("returns nothing when there is no published content", () => {
    expect(planDay({ ...base, activities: [] })).toEqual([]);
  });
});
