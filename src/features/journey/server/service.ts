import "server-only";
import { addDays } from "@/lib/dates";
import type { SupabaseServerClient } from "@/server/db/server";
import type { PlannedSuggestion, PlannerActivity } from "../engine";

const activityColumns = "id, slug, title, summary, category, duration_minutes, energy_required, best_time";

export async function listPublishedActivities(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("activities")
    .select(activityColumns)
    .eq("status", "published")
    .order("title");
  if (error) throw new Error(`Failed to load activities: ${error.message}`);
  return data as (PlannerActivity & { summary: string })[];
}

export async function getPublishedActivity(supabase: SupabaseServerClient, slug: string) {
  const { data, error } = await supabase
    .from("activities")
    .select(`${activityColumns}, instructions`)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(`Failed to load activity: ${error.message}`);
  return data;
}

export async function listJourneyItems(supabase: SupabaseServerClient, userId: string, date: string) {
  const { data, error } = await supabase
    .from("journey_items")
    .select(
      `id, status, source, reason, position, scheduled_date, rescheduled_from, completed_at,
       activity:activities (${activityColumns})`,
    )
    .eq("user_id", userId)
    .eq("scheduled_date", date)
    .order("position")
    .order("created_at");
  if (error) throw new Error(`Failed to load journey: ${error.message}`);
  // An activity unpublished after planning disappears from view (RLS hides it).
  return data.filter((item) => item.activity !== null);
}

export type JourneyItem = Awaited<ReturnType<typeof listJourneyItems>>[number];

/** Activity ids completed / skipped recently — used to keep plans varied. */
export async function recentHistory(supabase: SupabaseServerClient, userId: string, today: string) {
  const { data, error } = await supabase
    .from("journey_items")
    .select("activity_id, status, scheduled_date")
    .eq("user_id", userId)
    .gte("scheduled_date", addDays(today, -7))
    .lt("scheduled_date", today)
    .in("status", ["completed", "skipped"]);
  if (error) throw new Error(`Failed to load history: ${error.message}`);
  const since3 = addDays(today, -3);
  return {
    recentlyCompleted: data
      .filter((r) => r.status === "completed" && r.scheduled_date >= since3)
      .map((r) => r.activity_id),
    recentlySkipped: data.filter((r) => r.status === "skipped").map((r) => r.activity_id),
  };
}

/** Insert suggestions; re-running is harmless thanks to the unique constraint. */
export async function insertSuggestions(
  supabase: SupabaseServerClient,
  userId: string,
  date: string,
  suggestions: PlannedSuggestion[],
  startPosition = 0,
) {
  if (suggestions.length === 0) return;
  const { error } = await supabase.from("journey_items").upsert(
    suggestions.map((s, i) => ({
      user_id: userId,
      activity_id: s.activity.id,
      scheduled_date: date,
      position: startPosition + i,
      source: "generated",
      reason: s.reason,
    })),
    { onConflict: "user_id,activity_id,scheduled_date", ignoreDuplicates: true },
  );
  if (error) throw new Error(`Failed to save plan: ${error.message}`);
}

export async function addManualItem(
  supabase: SupabaseServerClient,
  userId: string,
  activityId: string,
  date: string,
): Promise<"added" | "exists"> {
  const { count } = await supabase
    .from("journey_items")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("scheduled_date", date);
  const { error } = await supabase.from("journey_items").insert({
    user_id: userId,
    activity_id: activityId,
    scheduled_date: date,
    position: Math.min(count ?? 0, 50),
    source: "manual",
    reason: "You added this",
  });
  if (error?.code === "23505") return "exists";
  if (error) throw new Error(`Failed to add activity: ${error.message}`);
  return "added";
}

export async function setItemStatus(
  supabase: SupabaseServerClient,
  userId: string,
  itemId: string,
  status: "planned" | "completed" | "skipped",
) {
  const { data, error } = await supabase
    .from("journey_items")
    .update({ status, completed_at: status === "completed" ? new Date().toISOString() : null })
    .eq("id", itemId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(`Failed to update activity: ${error.message}`);
  return data.length > 0;
}

export async function rescheduleItem(
  supabase: SupabaseServerClient,
  userId: string,
  itemId: string,
  toDate: string,
): Promise<"moved" | "exists" | "missing"> {
  const { data: item, error: readError } = await supabase
    .from("journey_items")
    .select("scheduled_date, rescheduled_from")
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (readError) throw new Error(`Failed to load activity: ${readError.message}`);
  if (!item) return "missing";
  const { error } = await supabase
    .from("journey_items")
    .update({
      scheduled_date: toDate,
      rescheduled_from: item.rescheduled_from ?? item.scheduled_date,
      status: "planned",
      completed_at: null,
      position: 50,
    })
    .eq("id", itemId)
    .eq("user_id", userId);
  if (error?.code === "23505") return "exists";
  if (error) throw new Error(`Failed to reschedule: ${error.message}`);
  return "moved";
}

export async function removeItem(supabase: SupabaseServerClient, userId: string, itemId: string) {
  const { error } = await supabase.from("journey_items").delete().eq("id", itemId).eq("user_id", userId);
  if (error) throw new Error(`Failed to remove activity: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Favourites
// ---------------------------------------------------------------------------
export async function listSavedActivityIds(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("favourites")
    .select("content_id")
    .eq("user_id", userId)
    .eq("content_type", "activity");
  if (error) throw new Error(`Failed to load saved items: ${error.message}`);
  return new Set(data.map((f) => f.content_id));
}

export async function listSavedActivities(supabase: SupabaseServerClient, userId: string) {
  const ids = [...(await listSavedActivityIds(supabase, userId))];
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("activities")
    .select(`${activityColumns}, summary`)
    .in("id", ids)
    .eq("status", "published")
    .order("title");
  if (error) throw new Error(`Failed to load saved activities: ${error.message}`);
  return data;
}

export async function setSaved(supabase: SupabaseServerClient, userId: string, activityId: string, saved: boolean) {
  if (saved) {
    const { error } = await supabase
      .from("favourites")
      .upsert(
        { user_id: userId, content_type: "activity", content_id: activityId },
        { onConflict: "user_id,content_type,content_id", ignoreDuplicates: true },
      );
    if (error) throw new Error(`Failed to save: ${error.message}`);
  } else {
    const { error } = await supabase
      .from("favourites")
      .delete()
      .eq("user_id", userId)
      .eq("content_type", "activity")
      .eq("content_id", activityId);
    if (error) throw new Error(`Failed to unsave: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Completions (progress)
// ---------------------------------------------------------------------------
export async function listCompletionsSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("activity_completions")
    .select("completed_on, category, duration_minutes")
    .eq("user_id", userId)
    .gte("completed_on", fromDate)
    .order("completed_on");
  if (error) throw new Error(`Failed to load completions: ${error.message}`);
  return data;
}
