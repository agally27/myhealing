import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { CheckinInput } from "../schemas";

export async function getCheckinForDate(supabase: SupabaseServerClient, userId: string, date: string) {
  const { data, error } = await supabase
    .from("daily_checkins")
    .select("*")
    .eq("user_id", userId)
    .eq("checkin_date", date)
    .maybeSingle();
  if (error) throw new Error(`Failed to load check-in: ${error.message}`);
  return data;
}

export async function listCheckinsSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("daily_checkins")
    .select("checkin_date, mood, energy, stress, sleep_quality")
    .eq("user_id", userId)
    .gte("checkin_date", fromDate)
    .order("checkin_date", { ascending: true });
  if (error) throw new Error(`Failed to load check-ins: ${error.message}`);
  return data;
}

/** One check-in per local day; saving again updates it. */
export async function upsertCheckin(supabase: SupabaseServerClient, userId: string, date: string, input: CheckinInput) {
  const { error } = await supabase.from("daily_checkins").upsert(
    {
      user_id: userId,
      checkin_date: date,
      mood: input.mood,
      energy: input.energy,
      stress: input.stress,
      sleep_quality: input.sleepQuality,
      note: input.note,
    },
    { onConflict: "user_id,checkin_date" },
  );
  if (error) throw new Error(`Failed to save check-in: ${error.message}`);
}

export async function listCheckinNotesSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("daily_checkins")
    .select("checkin_date, mood, note")
    .eq("user_id", userId)
    .gte("checkin_date", fromDate)
    .not("note", "is", null)
    .order("checkin_date", { ascending: false })
    .limit(20);
  if (error) throw new Error(`Failed to load notes: ${error.message}`);
  return data;
}
