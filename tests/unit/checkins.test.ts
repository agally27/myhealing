import { describe, expect, it } from "vitest";
import { scaleLabel, suggestsSupport } from "@/features/checkins/scales";
import { checkinSchema } from "@/features/checkins/schemas";

describe("check-ins", () => {
  it("coerces form values and treats optional fields as null", () => {
    expect(checkinSchema.parse({ mood: "4", energy: "3", stress: "2", sleepQuality: "", note: "  " })).toEqual({
      mood: 4,
      energy: 3,
      stress: 2,
      sleepQuality: null,
      note: null,
    });
  });

  it("rejects missing or out-of-range scores", () => {
    expect(checkinSchema.safeParse({ mood: "", energy: "3", stress: "2" }).success).toBe(false);
    expect(checkinSchema.safeParse({ mood: "6", energy: "3", stress: "2" }).success).toBe(false);
    expect(checkinSchema.safeParse({ mood: "2.5", energy: "3", stress: "2" }).success).toBe(false);
  });

  it("caps note length", () => {
    expect(checkinSchema.safeParse({ mood: 3, energy: 3, stress: 3, note: "x".repeat(501) }).success).toBe(false);
  });

  it("labels scale values", () => {
    expect(scaleLabel("mood", 5)).toBe("Bright");
    expect(scaleLabel("stress", 1)).toBe("Calm");
    expect(scaleLabel("energy", null)).toBeNull();
  });

  it("surfaces support for very low mood or very high stress", () => {
    expect(suggestsSupport({ mood: 1, stress: 2 })).toBe(true);
    expect(suggestsSupport({ mood: 3, stress: 5 })).toBe(true);
    expect(suggestsSupport({ mood: 3, stress: 3 })).toBe(false);
  });
});
