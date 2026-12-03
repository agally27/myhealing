"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { routes } from "@/lib/routes";
import {
  aiPermissionsSchema,
  allPreferencesSchema,
  formDataToObject,
  profileStepSchema,
} from "@/features/preferences/schemas";
import { setAiPermissions, updatePreferences, updateProfile } from "@/features/preferences/server/service";
import { writeAuditLog } from "@/server/audit";
import { requireUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

const PREFERENCE_ARRAY_KEYS = ["interests", "preferredActivities", "dietaryPreferences", "allergies", "contentFormats"];

export async function updateDetailsAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = profileStepSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);
  const user = await requireUser();
  try {
    const supabase = await createSupabaseServerClient();
    await updateProfile(supabase, user.id, { display_name: parsed.data.displayName, timezone: parsed.data.timezone });
  } catch (err) {
    console.error("[profile] details failed", err);
    return fail("We couldn't save your details. Please try again.");
  }
  refresh();
  revalidatePath(routes.home);
  return { ok: true, message: "Your details are saved." };
}

export async function updatePreferencesAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = allPreferencesSchema.safeParse(formDataToObject(formData, PREFERENCE_ARRAY_KEYS));
  if (!parsed.success) return fail("Please check your choices.", z.flattenError(parsed.error).fieldErrors);
  const p = parsed.data;

  const user = await requireUser();
  try {
    const supabase = await createSupabaseServerClient();
    await updatePreferences(supabase, user.id, {
      interests: p.interests,
      activity_level: p.activityLevel,
      preferred_time: p.preferredTime,
      daily_minutes: p.dailyMinutes,
      yoga_experience: p.yogaExperience,
      meditation_experience: p.meditationExperience,
      preferred_activities: p.preferredActivities,
      dietary_preferences: p.dietaryPreferences,
      allergies: p.allergies,
      content_formats: p.contentFormats,
    });
  } catch (err) {
    console.error("[profile] preferences failed", err);
    return fail("We couldn't save your preferences. Please try again.");
  }
  refresh();
  return { ok: true, message: "Your preferences are saved." };
}

export async function updateAiPermissionsAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = aiPermissionsSchema.safeParse(formDataToObject(formData, ["scopes"]));
  if (!parsed.success) return fail("Invalid selection.");
  const user = await requireUser();
  try {
    const supabase = await createSupabaseServerClient();
    await setAiPermissions(supabase, user.id, parsed.data.scopes);
  } catch (err) {
    console.error("[profile] ai permissions failed", err);
    return fail("We couldn't save your AI permissions. Please try again.");
  }
  // Consent changes are recorded for accountability (scopes only, no content).
  await writeAuditLog({
    actorId: user.id,
    action: "ai_permissions.updated",
    entity: "ai_permissions",
    entityId: user.id,
    metadata: { granted: parsed.data.scopes },
  });
  refresh();
  return { ok: true, message: "Your AI permissions are saved." };
}
