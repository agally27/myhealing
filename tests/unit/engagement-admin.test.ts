import { describe, expect, it } from "vitest";
import { contentType, contentTypes } from "@/features/admin/content-types";
import { childSchemas, describeDbError, numberRows, readFields } from "@/features/admin/validation";
import {
  challengeProgress,
  formatMinutes,
  labelOf,
  natureSettings,
  weeklyMinutes,
} from "@/features/engagement/options";
import { isProtectedPath } from "@/lib/routes";

describe("challengeProgress", () => {
  it("counts days done in any order and points at the first gap", () => {
    expect(challengeProgress(5, [3, 1])).toEqual({ done: 2, total: 5, next: 2, complete: false });
  });
  it("ignores days outside the challenge and duplicates", () => {
    expect(challengeProgress(3, [0, 1, 1, 4, 9])).toEqual({ done: 1, total: 3, next: 2, complete: false });
  });
  it("is complete once every day is done, with no next day", () => {
    expect(challengeProgress(3, [3, 2, 1])).toEqual({ done: 3, total: 3, next: null, complete: true });
  });
});

describe("nature and detox helpers", () => {
  it("totals the 7 days ending today, inclusive", () => {
    const entries = [
      { occurred_on: "2026-12-05", minutes: 30 },
      { occurred_on: "2026-11-29", minutes: 20 },
      { occurred_on: "2026-11-28", minutes: 999 },
      { occurred_on: "2026-12-06", minutes: 999 },
    ];
    expect(weeklyMinutes(entries, "2026-12-05")).toBe(50);
  });
  it("formats minutes as hours and minutes", () => {
    expect(formatMinutes(0)).toBe("0 min");
    expect(formatMinutes(45)).toBe("45 min");
    expect(formatMinutes(60)).toBe("1 h");
    expect(formatMinutes(90)).toBe("1 h 30 min");
  });
  it("labels known options and falls back to the raw value", () => {
    expect(labelOf(natureSettings, "woodland")).toBe("Woodland");
    expect(labelOf(natureSettings, "moon")).toBe("moon");
    expect(labelOf(natureSettings, null)).toBe("");
  });
});

function form(entries: Record<string, string | string[]>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const x of [v].flat()) fd.append(k, x);
  return fd;
}

describe("admin content validation", () => {
  const challenges = contentType("challenges")!;

  it("knows every content type the portal manages", () => {
    expect(contentTypes.map((t) => t.key).sort()).toEqual(
      ["activities", "affirmations", "articles", "audio", "challenges", "news-sources", "recipes", "therapies"].sort(),
    );
    expect(contentType("nope")).toBeNull();
  });

  it("accepts a valid challenge and coerces numbers", () => {
    const r = readFields(
      challenges,
      form({
        slug: "seven-days",
        title: " Seven days ",
        summary: "S",
        description: "D",
        theme: "nature",
        duration_days: "7",
      }),
    );
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ slug: "seven-days", title: "Seven days", duration_days: 7 });
  });

  it("rejects bad slugs, unknown themes and out-of-range lengths", () => {
    const r = readFields(
      challenges,
      form({ slug: "Bad Slug", title: "T", summary: "S", description: "D", theme: "detox-diet", duration_days: "31" }),
    );
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["slug", "theme", "duration_days"]));
  });

  it("validates child rows and numbers them", () => {
    expect(childSchemas.days.safeParse([]).success).toBe(false);
    expect(childSchemas.days.safeParse([{ title: "T", prompt: "", activity_id: "" }]).success).toBe(false);
    const days = childSchemas.days.parse([{ title: "A", prompt: "P", activity_id: "" }]);
    expect(numberRows("days", days)).toEqual([{ title: "A", prompt: "P", activity_id: null, day_number: 1 }]);
    expect(childSchemas.references.safeParse([{ citation: "C", url: "http://x" }]).success).toBe(false);
    const refs = childSchemas.references.parse([
      { citation: "C", url: "" },
      { citation: "D", url: "https://doi.org/x" },
    ]);
    expect(numberRows("references", refs)).toMatchObject([{ position: 0 }, { position: 1 }]);
  });

  it("maps database rules to plain English", () => {
    expect(describeDbError({ code: "23505", message: "duplicate key", details: "Key (slug)=(x)" })).toMatch(/slug/);
    expect(
      describeDbError({ code: "23514", message: 'violates check constraint "recipes_published_allergens_reviewed"' }),
    ).toBe("Tick “Allergens reviewed” before publishing.");
    const trigger = "A challenge needs a prompt for each of its 7 days before it can be published";
    expect(describeDbError({ code: "23514", message: trigger })).toBe(trigger);
    expect(describeDbError({ code: "23514", message: 'violates check constraint "x"' })).toMatch(/publishing rules/);
    expect(describeDbError({ code: "42501", message: "denied" })).toMatch(/permission/);
    expect(describeDbError({ code: "XX000", message: "boom" })).toBeNull();
  });

  it("protects every admin route", () => {
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/users")).toBe(true);
    expect(isProtectedPath("/administrator")).toBe(false);
  });
});
