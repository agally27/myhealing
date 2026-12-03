import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";

/** Deterministic affirmation of the day from published editorial content. */
export async function getDailyAffirmation(supabase: SupabaseServerClient, dateKey: string) {
  const { data, error } = await supabase.rpc("daily_affirmation", { for_date: dateKey }).maybeSingle();
  if (error) throw new Error(`Failed to load affirmation: ${error.message}`);
  return data ? { id: data.id, body: data.body, category: data.category } : null;
}
