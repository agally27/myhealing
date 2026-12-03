import { describe, expect, it } from "vitest";
import {
  addDays,
  dayPartForHour,
  formatLongDate,
  greeting,
  isValidTimeZone,
  lastNDays,
  localDateKey,
  localHour,
  weekdayShort,
} from "@/lib/dates";

describe("dates", () => {
  // 2026-12-03T23:30Z: still the 3rd in London, already the 4th in Tokyo.
  const instant = new Date("2026-12-03T23:30:00Z");

  it("computes the member's local calendar day", () => {
    expect(localDateKey(instant, "Europe/London")).toBe("2026-12-03");
    expect(localDateKey(instant, "Asia/Tokyo")).toBe("2026-12-04");
    expect(localDateKey(instant, "America/Los_Angeles")).toBe("2026-12-03");
  });

  it("falls back to Europe/London for invalid timezones", () => {
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(localDateKey(instant, "Not/AZone")).toBe("2026-12-03");
    expect(localDateKey(instant, null)).toBe("2026-12-03");
  });

  it("computes the local hour", () => {
    expect(localHour(instant, "Europe/London")).toBe(23);
    expect(localHour(instant, "Asia/Tokyo")).toBe(8);
  });

  it("maps hours to day parts and greetings", () => {
    expect(dayPartForHour(4)).toBe("night");
    expect(dayPartForHour(5)).toBe("morning");
    expect(dayPartForHour(12)).toBe("afternoon");
    expect(dayPartForHour(17)).toBe("evening");
    expect(dayPartForHour(22)).toBe("night");
    expect(greeting("morning", " Sam ")).toBe("Good morning, Sam");
    expect(greeting("evening", "")).toBe("Good evening");
  });

  it("formats a long date in the member's timezone", () => {
    expect(formatLongDate(instant, "Europe/London")).toBe("Thursday 3 December");
    expect(formatLongDate(instant, "Asia/Tokyo")).toBe("Friday 4 December");
  });

  it("does calendar arithmetic across month, year and DST boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-29", -1)).toBe("2026-03-28");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(lastNDays("2026-12-03", 3)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
    expect(weekdayShort("2026-12-03")).toBe("Thu");
  });
});
