"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { routes } from "@/lib/routes";
import { addGoalsFromTemplates } from "@/features/goals/server/service";
import {
  aiPermissionsSchema,
  contentStepSchema,
  experienceStepSchema,
  formDataToObject,
  goalsStepSchema,
  interestsStepSchema,
  lifestyleStepSchema,
  nutritionStepSchema,
  profileStepSchema,
} from "@/features/preferences/schemas";
import { setAiPermissions, updatePreferences, updateProfile } from "@/features/preferences/server/service";
import { requireUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import type { OnboardingStep } from "./steps";

const invalid = (error: z.ZodError) =>
  fail("Please check your answers.", z.flattenError(error).fieldErrors as Record<string, string[]>);

/** Save one onboarding step. Every step is optional — skipping simply doesn't call this. */
export async function saveOnboardingStepAction(
  step: OnboardingStep,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();

  try {
    switch (step) {
      case "welcome": {
        const parsed = profileStepSchema.safeParse(formDataToObject(formData));
        if (!parsed.success) return invalid(parsed.error);
        await updateProfile(supabase, user.id, {
          display_name: parsed.data.displayName,
          timezone: parsed.data.timezone,
        });
        break;
      }
      case "goals": {
        const parsed = goalsStepSchema.safeParse(formDataToObject(formData, ["goals"]));
        if (!parsed.success) return invalid(parsed.error);
        await addGoalsFromTemplates(supabase, user.id, parsed.data.goals);
        break;
      }
      case "interests": {
        const parsed = interestsStepSchema.safeParse(formDataToObject(formData, ["interests"]));
        if (!parsed.success) return invalid(parsed.error);
        await updatePreferences(supabase, user.id, { interests: parsed.data.interests });
        break;
      }
      case "lifestyle": {
        const parsed = lifestyleStepSchema.safeParse(formDataToObject(formData));
        if (!parsed.success) return invalid(parsed.error);
        await updatePreferences(supabase, user.id, {
          activity_level: parsed.data.activityLevel,
          preferred_time: parsed.data.preferredTime,
          daily_minutes: parsed.data.dailyMinutes,
        });
        break;
      }
      case "experience": {
        const parsed = experienceStepSchema.safeParse(formDataToObject(formData, ["preferredActivities"]));
        if (!parsed.success) return invalid(parsed.error);
        await updatePreferences(supabase, user.id, {
          yoga_experience: parsed.data.yogaExperience,
          meditation_experience: parsed.data.meditationExperience,
          preferred_activities: parsed.data.preferredActivities,
        });
        break;
      }
      case "nutrition": {
        const parsed = nutritionStepSchema.safeParse(formDataToObject(formData, ["dietaryPreferences", "allergies"]));
        if (!parsed.success) return invalid(parsed.error);
        await updatePreferences(supabase, user.id, {
          dietary_preferences: parsed.data.dietaryPreferences,
          allergies: parsed.data.allergies,
        });
        break;
      }
      case "content": {
        const parsed = contentStepSchema.safeParse(formDataToObject(formData, ["contentFormats"]));
        if (!parsed.success) return invalid(parsed.error);
        await updatePreferences(supabase, user.id, { content_formats: parsed.data.contentFormats });
        break;
      }
      case "privacy": {
        const parsed = aiPermissionsSchema.safeParse(formDataToObject(formData, ["scopes"]));
        if (!parsed.success) return invalid(parsed.error);
        await setAiPermissions(supabase, user.id, parsed.data.scopes);
        break;
      }
    }
  } catch (err) {
    console.error("[onboarding] save failed", step, err);
    return fail("We couldn't save that just now. Please try again.");
  }

  return { ok: true };
}

/** Finish (or skip the rest of) onboarding. */
export async function completeOnboardingAction() {
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  await updateProfile(supabase, user.id, { onboarding_completed_at: new Date().toISOString() });
  redirect(routes.home);
}
