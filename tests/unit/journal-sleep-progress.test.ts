import { describe, expect, it } from "vitest";
import { entrySchema, journalFilterSchema, parseTags } from "@/features/journal/schemas";
import { sniffImageType } from "@/features/journal/images";
import { averageBedtime, formatDuration, sleepDuration, summariseSleep } from "@/features/sleep/summary";
import { sleepSchema } from "@/features/sleep/schemas";
import { currentStreak, parseRange, summariseActivity, summariseCheckins } from "@/features/progress/summaries";
import { addDays, addMonths, monthGrid, monthRange } from "@/lib/dates";

describe("journal", () => {
  it("normalises tags", () => {
    expect(parseTags(" Calm, #Family ,calm,,  work   life ")).toEqual(["calm", "family", "work life"]);
  });

  it("validates entries", () => {
    const ok = entrySchema.safeParse({ entryDate: "2026-12-03", body: "  Hello  ", mood: "", tags: "a, b" });
    expect(ok.success && ok.data).toMatchObject({ body: "Hello", mood: null, isPrivate: false, tags: ["a", "b"] });
    expect(entrySchema.safeParse({ entryDate: "2026-12-03", body: "   " }).success).toBe(false);
    const priv = entrySchema.safeParse({ entryDate: "2026-12-03", body: "x", isPrivate: "on" });
    expect(priv.success && priv.data.isPrivate).toBe(true);
    const tooMany = entrySchema.safeParse({ entryDate: "2026-12-03", body: "x", tags: "a,b,c,d,e,f,g,h,i,j,k" });
    expect(tooMany.success).toBe(false);
  });

  it("ignores invalid filter params rather than failing", () => {
    expect(journalFilterSchema.parse({ view: "nope", month: "2026-13-01", date: "x", q: "river" })).toEqual({
      q: "river",
    });
  });

  it("detects real image types from bytes", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns="))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});

describe("sleep", () => {
  it("computes durations across midnight", () => {
    expect(sleepDuration("23:00", "07:00")).toBe(480);
    expect(sleepDuration("01:30", "08:00")).toBe(390);
    expect(sleepDuration("14:00", "15:30")).toBe(90);
    expect(formatDuration(450)).toBe("7h 30m");
    expect(formatDuration(480)).toBe("8h");
  });

  it("averages bedtimes around midnight sensibly", () => {
    expect(averageBedtime(["23:00", "01:00"])).toBe("00:00");
    expect(averageBedtime(["22:00", "23:00"])).toBe("22:30");
  });

  it("validates input", () => {
    expect(
      sleepSchema.safeParse({ sleepDate: "2026-12-03", bedTime: "23:00", wakeTime: "23:00", quality: 3 }).success,
    ).toBe(false);
    expect(
      sleepSchema.safeParse({ sleepDate: "2026-12-03", bedTime: "23:00", wakeTime: "07:00", quality: 6 }).success,
    ).toBe(false);
  });

  it("offers gentle, guideline-based observations only with enough data", () => {
    const row = (d: string, bed: string, mins: number, q: number) => ({
      sleep_date: d,
      bed_time: bed,
      duration_minutes: mins,
      quality: q,
    });
    expect(summariseSleep([row("2026-12-01", "23:00", 300, 2)]).observations).toEqual([]);
    const short = summariseSleep([
      row("2026-12-01", "23:00", 330, 2),
      row("2026-12-02", "23:15", 360, 2),
      row("2026-12-03", "23:30", 480, 4),
      row("2026-12-04", "23:00", 500, 5),
    ]);
    expect(short.observations[0]).toMatch(/NHS suggests most adults need 7 to 9 hours/);
    expect(short.observations.some((o) => o.includes("fairly consistent"))).toBe(true);
    expect(short.observations.some((o) => o.includes("Nights you rated as good"))).toBe(true);
  });
});

describe("progress", () => {
  it("summarises check-ins without clinical language", () => {
    const rows = Array.from({ length: 6 }, (_, i) => ({
      checkin_date: addDays("2026-12-01", i),
      mood: i < 3 ? 2 : 4,
      energy: 3,
      stress: 4,
    }));
    const s = summariseCheckins(rows, 7);
    expect(s.logged).toBe(6);
    expect(s.observations).toContain("Your mood has been a little brighter more recently.");
    expect(s.observations.join(" ")).toMatch(/Stress felt high on 6/);
    expect(summariseCheckins([], 7).observations).toEqual([]);
  });

  it("counts activity per day and by category", () => {
    const dates = ["2026-12-01", "2026-12-02", "2026-12-03"];
    const s = summariseActivity(
      [
        { completed_on: "2026-12-01", category: "yoga", duration_minutes: 10 },
        { completed_on: "2026-12-01", category: "breathing", duration_minutes: 4 },
        { completed_on: "2026-12-03", category: "yoga", duration_minutes: 15 },
        { completed_on: "2026-11-01", category: "yoga", duration_minutes: 15 },
      ],
      dates,
    );
    expect(s).toMatchObject({ perDay: [2, 0, 1], total: 3, minutes: 29, activeDays: 2 });
    expect(s.categories[0]).toEqual(["yoga", 2]);
  });

  it("computes a streak ending today or yesterday", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03"];
    expect(currentStreak(days, "2026-12-03", addDays)).toBe(3);
    expect(currentStreak(days, "2026-12-04", addDays)).toBe(3);
    expect(currentStreak(days, "2026-12-05", addDays)).toBe(0);
  });

  it("parses ranges defensively", () => {
    expect(parseRange("month")).toBe("month");
    expect(parseRange("quarter")).toBe("week");
    expect(parseRange("quarter", ["week", "month", "quarter"])).toBe("quarter");
    expect(parseRange(undefined)).toBe("week");
  });
});

describe("calendar dates", () => {
  it("builds Monday-first month grids", () => {
    const grid = monthGrid("2026-12"); // 1 Dec 2026 is a Tuesday
    expect(grid[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
    expect(monthRange("2027-02")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
});
