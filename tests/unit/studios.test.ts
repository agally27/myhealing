import { describe, expect, it } from "vitest";
import {
  breathState,
  breathingPatterns,
  cycleSeconds,
  cyclesForMinutes,
  getPattern,
} from "@/features/studios/breathing";
import { practiceLogSchema } from "@/features/studios/schemas";
import { bellTimes, bellsBetween, formatClock, instructionSteps, spokenDuration } from "@/features/studios/timer";

describe("breathing engine", () => {
  const box = getPattern("box");

  it("falls back to box breathing for unknown patterns", () => {
    expect(getPattern("nope").key).toBe("box");
  });
  it("has positive phases and sensible cycle lengths", () => {
    for (const p of breathingPatterns) {
      expect(p.phases.every((ph) => ph.seconds > 0)).toBe(true);
      expect(cycleSeconds(p)).toBeGreaterThan(5);
    }
    expect(cycleSeconds(getPattern("4-7-8"))).toBe(19);
  });
  it("fits whole cycles into the chosen minutes (at least one)", () => {
    expect(cyclesForMinutes(box, 1)).toBe(4);
    expect(cyclesForMinutes(getPattern("4-7-8"), 1)).toBe(3);
    expect(cyclesForMinutes(box, 0)).toBe(1);
  });
  it("tracks the phase and fullness through a cycle", () => {
    expect(breathState(box, 0, 2)).toMatchObject({ cycle: 0, phaseIndex: 0, fullness: 0, finished: false });
    expect(breathState(box, 2, 2)).toMatchObject({ phaseIndex: 0, fullness: 0.5, phaseRemaining: 2 });
    expect(breathState(box, 5, 2)).toMatchObject({ phaseIndex: 1, fullness: 1 });
    expect(breathState(box, 10, 2)).toMatchObject({ phaseIndex: 2, fullness: 0.5 });
    expect(breathState(box, 13, 2)).toMatchObject({ phaseIndex: 3, fullness: 0 });
    expect(breathState(box, 17, 2)).toMatchObject({ cycle: 1, phaseIndex: 0 });
  });
  it("handles fractional phases", () => {
    const even = getPattern("coherent");
    expect(breathState(even, 5.5, 1)).toMatchObject({ phaseIndex: 1, fullness: 1 });
  });
  it("finishes after the last cycle", () => {
    expect(breathState(box, 32, 2).finished).toBe(true);
    expect(breathState(box, 31.9, 2).finished).toBe(false);
  });
});

describe("timer helpers", () => {
  it("schedules interval bells strictly inside the session", () => {
    expect(bellTimes(600, 120)).toEqual([120, 240, 360, 480]);
    expect(bellTimes(600, 300)).toEqual([300]);
    expect(bellTimes(600, 0)).toEqual([]);
  });
  it("fires each bell once as the clock advances", () => {
    const times = [60, 120];
    expect(bellsBetween(times, 59.8, 60.05)).toEqual([60]);
    expect(bellsBetween(times, 60.05, 60.3)).toEqual([]);
    expect(bellsBetween(times, 0, 130)).toEqual([60, 120]);
  });
  it("formats clocks and spoken durations", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65.2)).toBe("1:06");
    expect(formatClock(600)).toBe("10:00");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(spokenDuration(61)).toBe("1 minute 1 second");
    expect(spokenDuration(0)).toBe("0 seconds");
  });
  it("splits instructions into steps, removing numbering", () => {
    expect(instructionSteps("1. Sit tall.\n2) Breathe in.\n\n- Fold forward\n• Rest")).toEqual([
      "Sit tall.",
      "Breathe in.",
      "Fold forward",
      "Rest",
    ]);
  });
});

describe("practice log validation", () => {
  it("accepts a normal session and rejects implausible ones", () => {
    expect(
      practiceLogSchema.safeParse({ studio: "meditation", practice: "timer", completedSeconds: 600 }).success,
    ).toBe(true);
    expect(practiceLogSchema.safeParse({ studio: "dancing", practice: "x", completedSeconds: 600 }).success).toBe(
      false,
    );
    expect(practiceLogSchema.safeParse({ studio: "yoga", practice: "x", completedSeconds: 99999 }).success).toBe(false);
    expect(practiceLogSchema.safeParse({ studio: "yoga", practice: "", completedSeconds: 60 }).success).toBe(false);
  });
});
