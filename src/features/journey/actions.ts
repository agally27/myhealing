"use server";

import { refresh } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { addDays, localDateKey, localHour } from "@/lib/dates";
import { getCheckinForDate } from "@/features/checkins/server/service";
import { listGoals } from "@/features/goals/server/service";
import { getPreferences } from "@/features/preferences/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { planDay } from "./engine";
import { activityIdSchema, itemIdSchema, itemStatusSchema, rescheduleSchema, saveActivitySchema } from "./schemas";
import {
  addManualItem,
  insertSuggestions,
  listJourneyItems,
  listPublishedActivities,
  recentHistory,
  removeItem,
  rescheduleItem,
  setItemStatus,
  setSaved,
} from "./server/service";

const sorry = "Something went wrong. Please try again.";

/** Build today's plan from the member's goals, preferences and check-in. */
export async function planMyDayAction(): Promise<ActionResult> {
  const { user, profile } = await requireMember();
  const now = new Date();
  const today = localDateKey(now, profile.timezone);
  try {
    const supabase = await createSupabaseServerClient();
    const [activities, prefs, goals, checkin, history, existing] = await Promise.all([
      listPublishedActivities(supabase),
      getPreferences(supabase, user.id),
      listGoals(supabase, user.id, ["active"]),
      getCheckinForDate(supabase, user.id, today),
      recentHistory(supabase, user.id, today),
      listJourneyItems(supabase, user.id, today),
    ]);
    if (activities.length === 0) return fail("There are no activities available yet. Please check back soon.");
    const pending = existing.filter((i) => i.status === "planned");
    if (pending.length >= 4) return { ok: true, message: "Your plan for today is ready." };

    const suggestions = planDay({
      activities,
      date: today,
      localHour: localHour(now, profile.timezone),
      dailyMinutes: prefs.daily_minutes,
      preferredTime: prefs.preferred_time,
      interests: prefs.interests,
      preferredActivities: prefs.preferred_activities,
      goals,
      checkin,
      ...history,
      alreadyPlanned: existing.map((i) => i.activity!.id),
      maxItems: existing.length === 0 ? 4 : Math.max(1, 4 - pending.length),
    });
    await insertSuggestions(supabase, user.id, today, suggestions, existing.length);
    refresh();
    return { ok: true, message: suggestions.length ? "Here's a gentle plan for today." : "No new suggestions today." };
  } catch (err) {
    console.error("[journey] plan failed", err);
    return fail(sorry);
  }
}

export async function setJourneyItemStatusAction(formData: FormData): Promise<ActionResult> {
  const parsed = itemStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    const found = await setItemStatus(supabase, user.id, parsed.data.itemId, parsed.data.status);
    if (!found) return fail("That activity could not be found.");
  } catch (err) {
    console.error("[journey] status failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function rescheduleJourneyItemAction(formData: FormData): Promise<ActionResult> {
  const parsed = rescheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please choose a day within the next two weeks.");
  const { user, profile } = await requireMember();
  const target = addDays(localDateKey(new Date(), profile.timezone), parsed.data.days);
  try {
    const supabase = await createSupabaseServerClient();
    const result = await rescheduleItem(supabase, user.id, parsed.data.itemId, target);
    if (result === "missing") return fail("That activity could not be found.");
    if (result === "exists") return fail("That activity is already planned for that day.");
  } catch (err) {
    console.error("[journey] reschedule failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: parsed.data.days === 1 ? "Moved to tomorrow." : "Moved to a later day." };
}

export async function removeJourneyItemAction(formData: FormData): Promise<ActionResult> {
  const parsed = itemIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await removeItem(supabase, user.id, parsed.data.itemId);
  } catch (err) {
    console.error("[journey] remove failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function addToTodayAction(formData: FormData): Promise<ActionResult> {
  const parsed = activityIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  try {
    const supabase = await createSupabaseServerClient();
    const result = await addManualItem(supabase, user.id, parsed.data.activityId, today);
    if (result === "exists") return { ok: true, message: "That's already on today's plan." };
  } catch (err) {
    console.error("[journey] add failed", err);
    return fail("That activity isn't available right now.");
  }
  refresh();
  return { ok: true, message: "Added to today's plan." };
}

export async function setActivitySavedAction(formData: FormData): Promise<ActionResult> {
  const parsed = saveActivitySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await setSaved(supabase, user.id, parsed.data.activityId, parsed.data.saved);
  } catch (err) {
    console.error("[journey] save failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: parsed.data.saved ? "Saved for later." : "Removed from saved." };
}
