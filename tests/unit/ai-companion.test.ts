import { describe, expect, it } from "vitest";
import {
  conversationTitle,
  excerpt,
  formatMemberContext,
  journalSearchQuery,
  scopesWithData,
} from "@/features/companion/context";
import { toChatTurns } from "@/features/companion/history";
import { formatEntriesForInsight, normaliseInsight } from "@/features/companion/insights";
import { normaliseProgramme, programmeDayDate, programmeRequestSchema } from "@/features/companion/programmes";
import { suggestsRisk } from "@/features/companion/safety";
import { applyAiPlan } from "@/features/journey/ai-plan";
import type { PlannedSuggestion } from "@/features/journey/engine";
import { resolveAiConfig } from "@/server/ai/config";

describe("resolveAiConfig", () => {
  it("is unconfigured without a key, never pretending", () => {
    expect(resolveAiConfig({})).toMatchObject({ status: "unconfigured" });
  });
  it("uses the default model and limit with a key", () => {
    expect(resolveAiConfig({ ANTHROPIC_API_KEY: "k" })).toEqual({
      status: "ready",
      provider: "anthropic",
      apiKey: "k",
      model: "claude-opus-5-5",
      dailyLimit: 30,
    });
  });
  it("honours overrides and rejects silly limits", () => {
    expect(resolveAiConfig({ ANTHROPIC_API_KEY: "k", AI_MODEL: "m", AI_DAILY_LIMIT: "5" })).toMatchObject({
      model: "m",
      dailyLimit: 5,
    });
    expect(resolveAiConfig({ ANTHROPIC_API_KEY: "k", AI_DAILY_LIMIT: "-1" })).toMatchObject({ dailyLimit: 30 });
  });
  it("allows the simulated provider except in Vercel production", () => {
    expect(resolveAiConfig({ AI_PROVIDER: "mock" })).toMatchObject({ status: "ready", provider: "mock" });
    expect(resolveAiConfig({ AI_PROVIDER: "mock", VERCEL_ENV: "production" })).toMatchObject({
      status: "unconfigured",
    });
    expect(resolveAiConfig({ AI_PROVIDER: "other", ANTHROPIC_API_KEY: "k" })).toMatchObject({ status: "unconfigured" });
  });
});

describe("suggestsRisk", () => {
  it.each([
    "I've been thinking about suicide",
    "I want to kill myself",
    "some days I don't want to be alive",
    "I keep hurting myself",
    "everyone would be better off without me",
    "I have chest pain and can't breathe",
  ])("flags %s", (text) => expect(suggestsRisk(text)).toBe(true));
  it.each(["I'm tired after work", "my yoga class killed my legs", "I want to sleep better"])(
    "does not flag %s",
    (text) => expect(suggestsRisk(text)).toBe(false),
  );
});

describe("member context", () => {
  it("is empty when nothing is shared", () => {
    expect(formatMemberContext({ today: "2026-12-03" })).toBe("");
    expect(scopesWithData({ today: "2026-12-03", goals: [], checkins: [] })).toEqual([]);
  });
  it("includes only the categories passed in, delimited as data", () => {
    const text = formatMemberContext({
      today: "2026-12-03",
      checkins: [
        { checkin_date: "2026-12-02", mood: 2, energy: 3, stress: 4, sleep_quality: null },
        { checkin_date: "2026-12-03", mood: 4, energy: 3, stress: 2, sleep_quality: 3 },
      ],
    });
    expect(text).toMatch(/^<member_context>/);
    expect(text).toContain("mood 3, energy 3, stress 3");
    expect(text).not.toContain("Sleep");
    expect(text).not.toContain("Journal");
  });
  it("caps journal excerpts at three and truncates them", () => {
    const body = "word ".repeat(300);
    const data = {
      today: "2026-12-03",
      journal: Array.from({ length: 5 }, (_, i) => ({ entry_date: `2026-12-0${i + 1}`, title: null, body })),
    };
    const text = formatMemberContext(data);
    expect(text.match(/^- 2026/gm)).toHaveLength(3);
    expect(excerpt(body).length).toBeLessThanOrEqual(401);
    expect(scopesWithData(data)).toEqual(["journal"]);
  });
  it("builds an any-word journal search, skipping filler", () => {
    expect(journalSearchQuery("I feel really tired about work and sleeping")).toBe("tired or work or sleeping");
    expect(journalSearchQuery("hi")).toBeNull();
  });
  it("titles conversations from the first message", () => {
    expect(conversationTitle("  Short   one ")).toBe("Short one");
    expect(conversationTitle("a ".repeat(50) + "end of a long message").length).toBeLessThanOrEqual(61);
  });
});

describe("toChatTurns", () => {
  it("starts with the member and alternates, merging repeats", () => {
    expect(
      toChatTurns([
        { role: "assistant", content: "orphan" },
        { role: "user", content: "a" },
        { role: "user", content: "b" },
        { role: "assistant", content: "c" },
      ]),
    ).toEqual([
      { role: "user", content: "a\n\nb" },
      { role: "assistant", content: "c" },
    ]);
  });
});

const activity = (slug: string, category: string, duration: number) =>
  ({
    activity: {
      id: slug,
      slug,
      title: slug,
      category,
      duration_minutes: duration,
      energy_required: "low",
      best_time: "any",
    },
    score: 1,
    reason: "rule reason",
  }) as PlannedSuggestion;

describe("applyAiPlan", () => {
  const candidates = [
    activity("a", "breathing", 5),
    activity("b", "breathing", 5),
    activity("c", "yoga", 10),
    activity("d", "nature", 10),
  ];
  it("keeps only valid candidate picks within the rules", () => {
    const plan = applyAiPlan(
      {
        picks: [
          { slug: "invented", reason: "x" },
          { slug: "a", reason: "  Calming   start " },
          { slug: "b", reason: "same category" },
          { slug: "a", reason: "repeat" },
          { slug: "c", reason: "stretch" },
          { slug: "d", reason: "over budget" },
        ],
      },
      candidates,
      { budget: 15, maxItems: 4 },
    );
    expect(plan.map((p) => [p.activity.slug, p.reason])).toEqual([
      ["a", "Calming start"],
      ["c", "stretch"],
    ]);
  });
  it("returns nothing when no pick is valid", () => {
    expect(applyAiPlan({ picks: [{ slug: "zzz", reason: "" }] }, candidates, { budget: 15, maxItems: 4 })).toEqual([]);
  });
});

describe("insights", () => {
  it("clamps themes and suggestions", () => {
    const result = normaliseInsight({
      summary: "s",
      themes: Array.from({ length: 6 }, (_, i) => ({ title: `t${i}`, observation: "o" })),
      suggestions: ["1", "2", "3", "4", " "],
      needsSupport: false,
    });
    expect(result.themes).toHaveLength(4);
    expect(result.suggestions).toEqual(["1", "2", "3"]);
  });
  it("formats entries oldest first, delimited", () => {
    const text = formatEntriesForInsight([
      { entry_date: "2026-12-03", title: null, body: "later", mood: null },
      { entry_date: "2026-12-01", title: "First", body: "earlier", mood: 4 },
    ]);
    expect(text).toBe(
      '<entry date="2026-12-01" mood="4/5">First: earlier</entry>\n<entry date="2026-12-03">later</entry>',
    );
  });
});

describe("programmes", () => {
  const day = (n: number, slug: string | null = null) => ({
    day: n,
    title: `Day ${n}`,
    guidance: "Do a thing",
    activitySlug: slug,
  });
  it("validates the request", () => {
    expect(programmeRequestSchema.safeParse({ focus: "sleep", durationDays: "14" }).success).toBe(true);
    expect(programmeRequestSchema.safeParse({ focus: "sleep", durationDays: "10" }).success).toBe(false);
    expect(programmeRequestSchema.safeParse({ focus: "", durationDays: "7" }).success).toBe(false);
  });
  it("requires every day exactly once and drops unknown activities", () => {
    const slugs = new Set(["breath"]);
    const days = [day(2, "invented"), day(1, "breath"), ...Array.from({ length: 5 }, (_, i) => day(i + 3)), day(3)];
    const draft = normaliseProgramme({ title: "T", summary: "S", days }, 7, slugs);
    expect(draft?.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(draft?.days[0].activitySlug).toBe("breath");
    expect(draft?.days[1].activitySlug).toBeNull();
    expect(normaliseProgramme({ title: "T", summary: "S", days: days.slice(0, 5) }, 7, slugs)).toBeNull();
  });
  it("schedules day 1 on the start date", () => {
    expect(programmeDayDate("2026-12-30", 1)).toBe("2026-12-30");
    expect(programmeDayDate("2026-12-30", 3)).toBe("2027-01-01");
  });
});
