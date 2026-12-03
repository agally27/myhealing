import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";

export async function getGlasses(supabase: SupabaseServerClient, userId: string, date: string) {
  const { data, error } = await supabase
    .from("hydration_records")
    .select("glasses")
    .eq("user_id", userId)
    .eq("record_date", date)
    .maybeSingle();
  if (error) throw new Error(`Failed to load hydration: ${error.message}`);
  return data?.glasses ?? 0;
}

export async function setGlasses(supabase: SupabaseServerClient, userId: string, date: string, glasses: number) {
  const { error } = await supabase
    .from("hydration_records")
    .upsert({ user_id: userId, record_date: date, glasses }, { onConflict: "user_id,record_date" });
  if (error) throw new Error(`Failed to save hydration: ${error.message}`);
}

export async function listHydrationSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("hydration_records")
    .select("record_date, glasses")
    .eq("user_id", userId)
    .gte("record_date", fromDate)
    .order("record_date");
  if (error) throw new Error(`Failed to load hydration: ${error.message}`);
  return data;
}
