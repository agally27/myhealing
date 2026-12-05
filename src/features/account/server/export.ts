import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";

/**
 * Everything we hold about a member, gathered through their own RLS-scoped
 * client (so it can never include anyone else's data). Extend this as new
 * personal tables are added — see tests/e2e for the completeness check.
 * Journal photos are listed by path; the files themselves stay in private storage.
 */
export async function buildAccountExport(supabase: SupabaseServerClient, user: { id: string; email: string | null }) {
  const [
    profile,
    preferences,
    aiPermissions,
    goals,
    checkins,
    journalEntries,
    journalTags,
    journalEntryTags,
    journalMedia,
    sleep,
    hydration,
    journeyItems,
    completions,
    favourites,
    conversations,
    messages,
    aiRequests,
    insights,
    programmes,
    programmeDays,
    practiceSessions,
    foodDiary,
    mealPlans,
    mealPlanItems,
    shoppingLists,
    shoppingListItems,
    affirmations,
    challengeRuns,
    challengeCheckins,
    nature,
    detox,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).single(),
    supabase.from("ai_permissions").select("*").eq("user_id", user.id).single(),
    supabase.from("wellness_goals").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("daily_checkins").select("*").eq("user_id", user.id).order("checkin_date"),
    supabase
      .from("journal_entries")
      .select("id, entry_date, entry_type, title, body, mood, is_favourite, is_private, created_at, updated_at")
      .eq("user_id", user.id)
      .order("entry_date"),
    supabase.from("journal_tags").select("*").eq("user_id", user.id).order("name"),
    supabase.from("journal_entry_tags").select("*").eq("user_id", user.id),
    supabase.from("journal_media").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("sleep_records").select("*").eq("user_id", user.id).order("sleep_date"),
    supabase.from("hydration_records").select("*").eq("user_id", user.id).order("record_date"),
    supabase
      .from("journey_items")
      .select("*, activity:activities(slug, title)")
      .eq("user_id", user.id)
      .order("scheduled_date"),
    supabase.from("activity_completions").select("*").eq("user_id", user.id).order("completed_on"),
    supabase.from("favourites").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("ai_conversations").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("ai_messages").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("ai_requests").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("ai_insights").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("programmes").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("programme_days").select("*").eq("user_id", user.id).order("day_number"),
    supabase.from("practice_sessions").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("food_diary_entries").select("*").eq("user_id", user.id).order("entry_date"),
    supabase.from("meal_plans").select("*").eq("user_id", user.id).order("week_start"),
    supabase.from("meal_plan_items").select("*, recipe:recipes(slug, title)").eq("user_id", user.id).order("plan_date"),
    supabase.from("shopping_lists").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("shopping_list_items").select("*").eq("user_id", user.id).order("position"),
    supabase
      .from("user_affirmations")
      .select("*, affirmation:affirmations(body)")
      .eq("user_id", user.id)
      .order("created_at"),
    supabase
      .from("challenge_enrolments")
      .select("*, challenge:challenges(title)")
      .eq("user_id", user.id)
      .order("created_at"),
    supabase.from("challenge_checkins").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("nature_sessions").select("*").eq("user_id", user.id).order("occurred_on"),
    supabase.from("detox_sessions").select("*").eq("user_id", user.id).order("occurred_on"),
  ]);

  const results = [
    profile,
    preferences,
    aiPermissions,
    goals,
    checkins,
    journalEntries,
    journalTags,
    journalEntryTags,
    journalMedia,
    sleep,
    hydration,
    journeyItems,
    completions,
    favourites,
    conversations,
    messages,
    aiRequests,
    insights,
    programmes,
    programmeDays,
    practiceSessions,
    foodDiary,
    mealPlans,
    mealPlanItems,
    shoppingLists,
    shoppingListItems,
    affirmations,
    challengeRuns,
    challengeCheckins,
    nature,
    detox,
  ];
  for (const result of results) {
    if (result.error) throw new Error(`Export failed: ${result.error.message}`);
  }

  return {
    format: "myhealing-export",
    version: 7,
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data,
    preferences: preferences.data,
    aiPermissions: aiPermissions.data,
    wellnessGoals: goals.data,
    dailyCheckins: checkins.data,
    journal: {
      entries: journalEntries.data,
      tags: journalTags.data,
      entryTags: journalEntryTags.data,
      photos: journalMedia.data,
    },
    sleepRecords: sleep.data,
    hydrationRecords: hydration.data,
    journeyItems: journeyItems.data,
    activityCompletions: completions.data,
    favourites: favourites.data,
    aiCompanion: {
      conversations: conversations.data,
      messages: messages.data,
      requestLog: aiRequests.data,
      reflections: insights.data,
    },
    programmes: { programmes: programmes.data, days: programmeDays.data },
    practiceSessions: practiceSessions.data,
    nutrition: {
      foodDiary: foodDiary.data,
      mealPlans: mealPlans.data,
      mealPlanItems: mealPlanItems.data,
      shoppingLists: shoppingLists.data,
      shoppingListItems: shoppingListItems.data,
    },
    affirmations: affirmations.data,
    challenges: { runs: challengeRuns.data, checkins: challengeCheckins.data },
    natureSessions: nature.data,
    detoxSessions: detox.data,
  };
}
