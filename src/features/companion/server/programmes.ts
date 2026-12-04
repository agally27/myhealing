import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { type ProgrammeDraft, programmeDayDate } from "../programmes";

/** All functions take the member's own client, so RLS is always enforced. */

export async function createProgramme(
  supabase: SupabaseServerClient,
  userId: string,
  draft: ProgrammeDraft,
  options: { focus: string; durationDays: number; activityIds: Map<string, string> },
) {
  const { data, error } = await supabase
    .from("programmes")
    .insert({
      user_id: userId,
      title: draft.title,
      summary: draft.summary,
      focus: options.focus,
      duration_days: options.durationDays,
      source: "ai",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to save programme: ${error.message}`);
  const { error: daysError } = await supabase.from("programme_days").insert(
    draft.days.map((d) => ({
      programme_id: data.id,
      user_id: userId,
      day_number: d.day,
      title: d.title,
      guidance: d.guidance,
      activity_id: d.activitySlug ? (options.activityIds.get(d.activitySlug) ?? null) : null,
    })),
  );
  if (daysError) {
    await supabase.from("programmes").delete().eq("id", data.id);
    throw new Error(`Failed to save programme days: ${daysError.message}`);
  }
  return data.id;
}

export async function listProgrammes(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("programmes")
    .select("id, title, summary, duration_days, status, start_date, created_at")
    .eq("user_id", userId)
    .neq("status", "archived")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw new Error(`Failed to load programmes: ${error.message}`);
  return data;
}

export async function getProgramme(supabase: SupabaseServerClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("programmes")
    .select(
      `id, title, summary, focus, duration_days, status, start_date, created_at,
       programme_days ( id, day_number, title, guidance, activities ( id, slug, title, duration_minutes ) )`,
    )
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load programme: ${error.message}`);
  if (!data) return null;
  const { programme_days, ...programme } = data;
  return { ...programme, days: [...programme_days].sort((a, b) => a.day_number - b.day_number) };
}

/** Completed programme activities, by date. */
export async function programmeProgress(supabase: SupabaseServerClient, userId: string, programmeId: string) {
  const { data, error } = await supabase
    .from("journey_items")
    .select("scheduled_date, status")
    .eq("user_id", userId)
    .eq("programme_id", programmeId);
  if (error) throw new Error(`Failed to load programme progress: ${error.message}`);
  return data;
}

/** Activate a draft programme and schedule its activities onto the member's journey. */
export async function startProgramme(supabase: SupabaseServerClient, userId: string, id: string, startDate: string) {
  const programme = await getProgramme(supabase, userId, id);
  if (!programme) throw new Error("Programme not found");
  if (programme.status !== "draft") return programme;
  const items = programme.days.flatMap((d) =>
    d.activities
      ? [
          {
            user_id: userId,
            activity_id: d.activities.id,
            scheduled_date: programmeDayDate(startDate, d.day_number),
            // After that day's own plan (positions are 0–50; programmes are at most 30 days).
            position: 20 + d.day_number,
            source: "programme",
            programme_id: id,
            reason: `Day ${d.day_number} of ${programme.title}`.slice(0, 200),
          },
        ]
      : [],
  );
  // Schedule first, then activate, so a failure never leaves an "active" programme with nothing planned.
  if (items.length) {
    const { error: itemsError } = await supabase
      .from("journey_items")
      .upsert(items, { onConflict: "user_id,activity_id,scheduled_date", ignoreDuplicates: true });
    if (itemsError) throw new Error(`Failed to schedule programme: ${itemsError.message}`);
  }
  const { error } = await supabase
    .from("programmes")
    .update({ status: "active", start_date: startDate })
    .eq("user_id", userId)
    .eq("id", id);
  if (error) {
    await supabase.from("journey_items").delete().eq("user_id", userId).eq("programme_id", id);
    throw new Error(`Failed to start programme: ${error.message}`);
  }
  return programme;
}

/** Archive a programme and remove its not-yet-done activities from the journey. */
export async function archiveProgramme(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("programmes").update({ status: "archived" }).eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to archive programme: ${error.message}`);
  const { error: itemsError } = await supabase
    .from("journey_items")
    .delete()
    .eq("user_id", userId)
    .eq("programme_id", id)
    .eq("status", "planned");
  if (itemsError) throw new Error(`Failed to clear programme activities: ${itemsError.message}`);
}

export async function deleteProgramme(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("programmes").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete programme: ${error.message}`);
}
