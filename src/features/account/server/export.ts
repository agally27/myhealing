import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";

/**
 * Everything we hold about a member, gathered through their own RLS-scoped
 * client (so it can never include anyone else's data). Extend this as new
 * personal tables are added — see tests/e2e for the completeness check.
 */
export async function buildAccountExport(supabase: SupabaseServerClient, user: { id: string; email: string | null }) {
  const [profile, preferences, aiPermissions, goals, checkins] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).single(),
    supabase.from("ai_permissions").select("*").eq("user_id", user.id).single(),
    supabase.from("wellness_goals").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("daily_checkins").select("*").eq("user_id", user.id).order("checkin_date"),
  ]);

  for (const result of [profile, preferences, aiPermissions, goals, checkins]) {
    if (result.error) throw new Error(`Export failed: ${result.error.message}`);
  }

  return {
    format: "myhealing-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data,
    preferences: preferences.data,
    aiPermissions: aiPermissions.data,
    wellnessGoals: goals.data,
    dailyCheckins: checkins.data,
  };
}
