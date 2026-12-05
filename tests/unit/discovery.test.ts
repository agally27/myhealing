import { describe, expect, it } from "vitest";
import { parseBody } from "@/features/discovery/body";
import {
  evidenceInfo,
  evidenceLevels,
  formatDay,
  formatDuration,
  isOneOf,
  readingMinutes,
  studyTypeLabels,
} from "@/features/discovery/options";
import { addPodcastSchema, ownAffirmationSchema, setSavedSchema } from "@/features/discovery/schemas";

describe("article bodies", () => {
  it("turns plain text into headings, paragraphs and lists", () => {
    const body = `First line
continues here.

## A heading

- one
- two
After the list.`;
    expect(parseBody(body)).toEqual([
      { type: "paragraph", text: "First line continues here." },
      { type: "heading", text: "A heading" },
      { type: "list", items: ["one", "two"] },
      { type: "paragraph", text: "After the list." },
    ]);
  });
  it("keeps markup as plain text (it is never rendered as HTML)", () => {
    expect(parseBody('<script>alert("x")</script>')).toEqual([
      { type: "paragraph", text: '<script>alert("x")</script>' },
    ]);
  });
  it("handles Windows line endings and empty input", () => {
    expect(parseBody("a\r\n\r\nb")).toHaveLength(2);
    expect(parseBody("   ")).toEqual([]);
  });
});

describe("options", () => {
  it("describes every evidence level in words", () => {
    for (const level of evidenceLevels) {
      expect(evidenceInfo[level].label).toBeTruthy();
      expect(evidenceInfo[level].description.length).toBeGreaterThan(20);
    }
  });
  it("labels preprints as not peer reviewed", () => {
    expect(studyTypeLabels.preprint).toMatch(/not yet peer reviewed/);
  });
  it("formats reading time, durations and dates", () => {
    expect(readingMinutes("word ".repeat(450))).toBe(2);
    expect(readingMinutes("short")).toBe(1);
    expect(formatDuration(2020)).toBe("34 min");
    expect(formatDuration(5400)).toBe("1 hr 30 min");
    expect(formatDuration(null)).toBeNull();
    expect(formatDay("2026-12-04T23:30:00Z")).toBe("4 December 2026");
    expect(formatDay("2026-06-30T23:30:00Z")).toBe("1 July 2026"); // UK summer time
    expect(formatDay("2026-12-05")).toBe("5 December 2026");
  });
  it("narrows values from the URL", () => {
    expect(isOneOf(evidenceLevels, "strong")).toBe(true);
    expect(isOneOf(evidenceLevels, "magic")).toBe(false);
    expect(isOneOf(evidenceLevels, ["strong"])).toBe(false);
  });
});

describe("input validation", () => {
  it("limits own affirmations to 280 characters", () => {
    expect(ownAffirmationSchema.safeParse({ body: "  I can rest.  " }).data).toEqual({ body: "I can rest." });
    expect(ownAffirmationSchema.safeParse({ body: "x".repeat(281) }).success).toBe(false);
    expect(ownAffirmationSchema.safeParse({ body: "  " }).success).toBe(false);
  });
  it("only saves known content types", () => {
    const id = "00000000-0000-4000-8000-000000000000";
    expect(setSavedSchema.safeParse({ contentType: "article", contentId: id, saved: "true" }).data?.saved).toBe(true);
    expect(setSavedSchema.safeParse({ contentType: "journal", contentId: id, saved: "true" }).success).toBe(false);
  });
  it("only accepts plain podcast ids", () => {
    expect(addPodcastSchema.safeParse({ provider: "apple", externalId: "1493806566" }).success).toBe(true);
    expect(addPodcastSchema.safeParse({ provider: "apple", externalId: "1/../x" }).success).toBe(false);
    expect(addPodcastSchema.safeParse({ provider: "youtube", externalId: "abc" }).success).toBe(false);
  });
});
