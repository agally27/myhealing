import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { SleepInput } from "../schemas";

export async function listSleepSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("sleep_records")
    .select("id, sleep_date, bed_time, wake_time, duration_minutes, quality, notes")
    .eq("user_id", userId)
    .gte("sleep_date", fromDate)
    .order("sleep_date", { ascending: false });
  if (error) throw new Error(`Failed to load sleep: ${error.message}`);
  return data.map((r) => ({ ...r, bed_time: r.bed_time.slice(0, 5), wake_time: r.wake_time.slice(0, 5) }));
}

export async function upsertSleep(supabase: SupabaseServerClient, userId: string, input: SleepInput) {
  const { error } = await supabase.from("sleep_records").upsert(
    {
      user_id: userId,
      sleep_date: input.sleepDate,
      bed_time: input.bedTime,
      wake_time: input.wakeTime,
      quality: input.quality,
      notes: input.notes,
    },
    { onConflict: "user_id,sleep_date" },
  );
  if (error) throw new Error(`Failed to save sleep: ${error.message}`);
}

export async function deleteSleep(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("sleep_records").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(`Failed to delete sleep record: ${error.message}`);
}
