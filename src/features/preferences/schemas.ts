import { z } from "zod";
import { isValidTimeZone } from "@/lib/dates";
import {
  activityLevelOptions,
  aiPermissionScopes,
  allergenOptions,
  contentFormatOptions,
  dailyMinuteOptions,
  dietaryOptions,
  experienceOptions,
  goalTemplates,
  interestOptions,
  preferredActivityOptions,
  preferredTimeOptions,
  valuesOf,
} from "./options";

/** Multi-select fields arrive as repeated FormData keys. */
const multi = <T extends [string, ...string[]]>(values: T, max = 30) =>
  z
    .array(z.enum(values))
    .max(max)
    .transform((v) => Array.from(new Set(v)));

/** Optional single choice; "" (cleared) becomes null. */
const optionalChoice = <T extends [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === "" || v === undefined ? null : v), z.enum(values).nullable());

const knownAllergens = new Set<string>(valuesOf(allergenOptions));

/** Free-text extra allergies, comma separated: trimmed, lowercased, de-duplicated. */
const customAllergies = z
  .string()
  .max(300)
  .optional()
  .transform((raw) =>
    (raw ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase().replace(/\s+/g, " "))
      .filter((s) => s.length > 0 && s.length <= 40),
  );

export const profileStepSchema = z.object({
  displayName: z.string().trim().min(1, "Tell us what to call you").max(60),
  timezone: z.string().max(64).refine(isValidTimeZone, "Unknown timezone"),
});

export const goalsStepSchema = z.object({ goals: multi(valuesOf(goalTemplates), 8) });

export const interestsStepSchema = z.object({ interests: multi(valuesOf(interestOptions)) });

export const lifestyleStepSchema = z.object({
  activityLevel: optionalChoice(valuesOf(activityLevelOptions)),
  preferredTime: optionalChoice(valuesOf(preferredTimeOptions)),
  dailyMinutes: z.preprocess(
    (v) => (v === "" || v === undefined ? null : Number(v)),
    z
      .number()
      .refine((n) => (dailyMinuteOptions as readonly number[]).includes(n), "Choose one of the options")
      .nullable(),
  ),
});

export const experienceStepSchema = z.object({
  yogaExperience: optionalChoice(valuesOf(experienceOptions)),
  meditationExperience: optionalChoice(valuesOf(experienceOptions)),
  preferredActivities: multi(valuesOf(preferredActivityOptions)),
});

const nutritionFields = z.object({
  dietaryPreferences: multi(valuesOf(dietaryOptions)),
  allergies: multi(valuesOf(allergenOptions)),
  allergiesOther: customAllergies,
});

function mergeAllergies<T extends z.infer<typeof nutritionFields>>({ allergies, allergiesOther, ...rest }: T) {
  return { ...rest, allergies: Array.from(new Set([...allergies, ...allergiesOther])).slice(0, 30) };
}

export const nutritionStepSchema = nutritionFields.transform(mergeAllergies);

export const contentStepSchema = z.object({ contentFormats: multi(valuesOf(contentFormatOptions), 10) });

/** Every preference at once (Profile → Preferences). */
export const allPreferencesSchema = interestsStepSchema
  .extend(lifestyleStepSchema.shape)
  .extend(experienceStepSchema.shape)
  .extend(contentStepSchema.shape)
  .extend(nutritionFields.shape)
  .transform(mergeAllergies);

const aiScopeValues = valuesOf(aiPermissionScopes);
export const aiPermissionsSchema = z.object({ scopes: multi(aiScopeValues, aiScopeValues.length) });

export const dashboardSectionsSchema = z.object({ visible: z.array(z.string().max(40)).max(30) });

/** Collect FormData into an object, treating the given keys as arrays. */
export function formDataToObject(formData: FormData, arrayKeys: readonly string[] = []) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    out[key] = arrayKeys.includes(key) ? formData.getAll(key) : formData.get(key);
  }
  for (const key of arrayKeys) out[key] ??= [];
  return out;
}

export function isKnownAllergen(value: string) {
  return knownAllergens.has(value);
}
