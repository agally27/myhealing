import { describe, expect, it } from "vitest";
import {
  aiPermissionsSchema,
  formDataToObject,
  goalsStepSchema,
  lifestyleStepSchema,
  nutritionStepSchema,
  profileStepSchema,
} from "@/features/preferences/schemas";

const fd = (entries: [string, string][]) => {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
};

describe("preference schemas", () => {
  it("collects repeated keys as arrays and defaults missing arrays", () => {
    const obj = formDataToObject(
      fd([
        ["interests", "yoga"],
        ["interests", "sleep"],
        ["name", "x"],
      ]),
      ["interests", "goals"],
    );
    expect(obj).toEqual({ interests: ["yoga", "sleep"], name: "x", goals: [] });
  });

  it("rejects unknown option values", () => {
    expect(goalsStepSchema.safeParse({ goals: ["sleep", "world-domination"] }).success).toBe(false);
  });

  it("de-duplicates multi-select values", () => {
    expect(goalsStepSchema.parse({ goals: ["sleep", "sleep", "calm"] }).goals).toEqual(["sleep", "calm"]);
  });

  it("treats empty single choices as null and validates minutes", () => {
    expect(lifestyleStepSchema.parse({ activityLevel: "", preferredTime: "morning", dailyMinutes: "15" })).toEqual({
      activityLevel: null,
      preferredTime: "morning",
      dailyMinutes: 15,
    });
    expect(lifestyleStepSchema.safeParse({ dailyMinutes: "17" }).success).toBe(false);
  });

  it("merges known and custom allergies safely", () => {
    const parsed = nutritionStepSchema.parse({
      dietaryPreferences: ["vegan"],
      allergies: ["peanuts"],
      allergiesOther: " Kiwi Fruit,  ,PEANUTS, kiwi   fruit",
    });
    expect(parsed.allergies).toEqual(["peanuts", "kiwi fruit"]);
  });

  it("validates timezone and display name", () => {
    expect(profileStepSchema.safeParse({ displayName: "Sam", timezone: "Europe/London" }).success).toBe(true);
    expect(profileStepSchema.safeParse({ displayName: "Sam", timezone: "Mars/Olympus" }).success).toBe(false);
    expect(profileStepSchema.safeParse({ displayName: "   ", timezone: "Europe/London" }).success).toBe(false);
  });

  it("only accepts known AI permission scopes", () => {
    expect(aiPermissionsSchema.safeParse({ scopes: ["allow_mood", "allow_journal"] }).success).toBe(true);
    expect(aiPermissionsSchema.safeParse({ scopes: ["allow_everything"] }).success).toBe(false);
  });
});

describe("allPreferencesSchema", () => {
  it("parses a complete preferences form and merges allergies", async () => {
    const { allPreferencesSchema } = await import("@/features/preferences/schemas");
    const parsed = allPreferencesSchema.parse({
      interests: ["yoga"],
      activityLevel: "moderate",
      preferredTime: "",
      dailyMinutes: "20",
      yogaExperience: "beginner",
      meditationExperience: "",
      preferredActivities: [],
      contentFormats: ["audio"],
      dietaryPreferences: ["vegan"],
      allergies: ["sesame"],
      allergiesOther: "kiwi",
    });
    expect(parsed).toMatchObject({ dailyMinutes: 20, preferredTime: null, allergies: ["sesame", "kiwi"] });
    expect(parsed).not.toHaveProperty("allergiesOther");
  });
});
