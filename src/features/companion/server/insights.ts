import "server-only";
import { addDays } from "@/lib/dates";
import type { SupabaseServerClient } from "@/server/db/server";
import { INSIGHT_MAX_ENTRIES, INSIGHT_PERIOD_DAYS, type Insight, storedInsightSchema } from "../insights";

/** Non-private entries from the reflection period only — never the whole journal. */
export async function loadEntriesForInsight(supabase: SupabaseServerClient, userId: string, today: string) {
  const from = addDays(today, -(INSIGHT_PERIOD_DAYS - 1));
  const { data, error } = await supabase
    .from("journal_entries")
    .select("entry_date, title, body, mood")
    .eq("user_id", userId)
    .eq("is_private", false)
    .gte("entry_date", from)
    .lte("entry_date", today)
    .order("entry_date", { ascending: false })
    .limit(INSIGHT_MAX_ENTRIES);
  if (error) throw new Error(`Failed to load journal entries: ${error.message}`);
  return { from, entries: data };
}

export async function saveInsight(
  supabase: SupabaseServerClient,
  userId: string,
  insight: Insight & { simulated?: boolean },
  period: { from: string; to: string },
  entryCount: number,
) {
  const { error } = await supabase.from("ai_insights").insert({
    user_id: userId,
    kind: "journal",
    period_start: period.from,
    period_end: period.to,
    content: JSON.parse(JSON.stringify(insight)),
    entry_count: entryCount,
  });
  if (error) throw new Error(`Failed to save reflection: ${error.message}`);
}

export async function listInsights(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("ai_insights")
    .select("id, period_start, period_end, entry_count, content, created_at")
    .eq("user_id", userId)
    .eq("kind", "journal")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw new Error(`Failed to load reflections: ${error.message}`);
  return data.flatMap((row) => {
    const content = storedInsightSchema.safeParse(row.content);
    return content.success ? [{ ...row, content: content.data }] : [];
  });
}

export async function deleteInsight(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("ai_insights").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete reflection: ${error.message}`);
}
