import "server-only";
import { addDays } from "@/lib/dates";
import { getAiPermissions, grantedScopes } from "@/features/preferences/server/service";
import type { SupabaseServerClient } from "@/server/db/server";
import {
  type ContextData,
  type ContextScope,
  MAX_JOURNAL_EXCERPTS,
  formatMemberContext,
  journalSearchQuery,
  scopeFromPermission,
  scopesWithData,
} from "../context";

const LOOKBACK_DAYS = 14;
const JOURNAL_LOOKBACK_DAYS = 90;

/**
 * Load only the categories the member has granted, through the member's own
 * RLS-scoped client. Journal access is limited to a few non-private entries
 * relevant to the current message — never the whole journal.
 */
export async function loadConsentedContext(
  supabase: SupabaseServerClient,
  userId: string,
  options: { today: string; displayName?: string | null; message?: string },
): Promise<{ granted: ContextScope[]; data: ContextData }> {
  const permissions = await getAiPermissions(supabase, userId);
  const granted = grantedScopes(permissions).map(scopeFromPermission);
  const has = (scope: ContextScope) => granted.includes(scope);
  const since = addDays(options.today, -(LOOKBACK_DAYS - 1));
  const data: ContextData = { today: options.today, displayName: options.displayName };

  const tasks: Promise<void>[] = [];

  if (has("preferences")) {
    tasks.push(
      (async () => {
        const { data: row, error } = await supabase
          .from("user_preferences")
          .select(
            "interests, preferred_time, daily_minutes, activity_level, yoga_experience, meditation_experience, dietary_preferences, allergies",
          )
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw new Error(`Failed to load preferences: ${error.message}`);
        data.preferences = row;
      })(),
    );
  }
  if (has("goals")) {
    tasks.push(
      (async () => {
        const { data: rows, error } = await supabase
          .from("wellness_goals")
          .select("title, category")
          .eq("user_id", userId)
          .eq("status", "active")
          .limit(10);
        if (error) throw new Error(`Failed to load goals: ${error.message}`);
        data.goals = rows;
      })(),
    );
  }
  if (has("mood")) {
    tasks.push(
      (async () => {
        // Scores only: free-text check-in notes are not shared.
        const { data: rows, error } = await supabase
          .from("daily_checkins")
          .select("checkin_date, mood, energy, stress, sleep_quality")
          .eq("user_id", userId)
          .gte("checkin_date", since)
          .order("checkin_date");
        if (error) throw new Error(`Failed to load check-ins: ${error.message}`);
        data.checkins = rows;
      })(),
    );
  }
  if (has("sleep")) {
    tasks.push(
      (async () => {
        const { data: rows, error } = await supabase
          .from("sleep_records")
          .select("sleep_date, duration_minutes, quality")
          .eq("user_id", userId)
          .gte("sleep_date", since)
          .order("sleep_date");
        if (error) throw new Error(`Failed to load sleep: ${error.message}`);
        data.sleep = rows;
      })(),
    );
  }
  if (has("activity")) {
    tasks.push(
      (async () => {
        const { data: rows, error } = await supabase
          .from("activity_completions")
          .select("completed_on, category, activities ( title )")
          .eq("user_id", userId)
          .gte("completed_on", since)
          .order("completed_on", { ascending: false })
          .limit(40);
        if (error) throw new Error(`Failed to load activity: ${error.message}`);
        data.activity = rows.map((r) => ({
          completed_on: r.completed_on,
          category: r.category,
          title: r.activities?.title ?? null,
        }));
      })(),
    );
  }
  const searchQuery = options.message ? journalSearchQuery(options.message) : null;
  if (has("journal") && searchQuery) {
    tasks.push(
      (async () => {
        const { data: rows, error } = await supabase
          .from("journal_entries")
          .select("entry_date, title, body")
          .eq("user_id", userId)
          .eq("is_private", false)
          .gte("entry_date", addDays(options.today, -JOURNAL_LOOKBACK_DAYS))
          .textSearch("search_vector", searchQuery, { type: "websearch", config: "english" })
          .order("entry_date", { ascending: false })
          .limit(MAX_JOURNAL_EXCERPTS);
        if (error) throw new Error(`Failed to load journal excerpts: ${error.message}`);
        data.journal = rows;
      })(),
    );
  }

  await Promise.all(tasks);
  return { granted, data };
}

export function renderContext(data: ContextData) {
  return { text: formatMemberContext(data), shared: scopesWithData(data) };
}
