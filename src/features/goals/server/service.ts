import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { goalTemplates, type GoalCategory } from "@/features/preferences/options";

export type GoalStatus = "active" | "completed" | "archived";

export async function listGoals(supabase: SupabaseServerClient, userId: string, statuses: GoalStatus[] = ["active"]) {
  const { data, error } = await supabase
    .from("wellness_goals")
    .select("id, title, category, status, completed_at, created_at")
    .eq("user_id", userId)
    .in("status", statuses)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Failed to load goals: ${error.message}`);
  return data;
}

export async function createGoal(
  supabase: SupabaseServerClient,
  userId: string,
  goal: { title: string; category: GoalCategory },
) {
  const { error } = await supabase.from("wellness_goals").insert({ user_id: userId, ...goal });
  if (error) throw new Error(`Failed to create goal: ${error.message}`);
}

export async function setGoalStatus(
  supabase: SupabaseServerClient,
  userId: string,
  goalId: string,
  status: GoalStatus,
) {
  const { data, error } = await supabase
    .from("wellness_goals")
    .update({ status, completed_at: status === "completed" ? new Date().toISOString() : null })
    .eq("id", goalId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(`Failed to update goal: ${error.message}`);
  return data.length > 0;
}

export async function deleteGoal(supabase: SupabaseServerClient, userId: string, goalId: string) {
  const { data, error } = await supabase
    .from("wellness_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(`Failed to delete goal: ${error.message}`);
  return data.length > 0;
}

/** Create goals from onboarding templates, skipping any the member already has active. */
export async function addGoalsFromTemplates(supabase: SupabaseServerClient, userId: string, templateValues: string[]) {
  if (templateValues.length === 0) return;
  const existing = await listGoals(supabase, userId, ["active"]);
  const existingTitles = new Set(existing.map((g) => g.title.toLowerCase()));
  const rows = goalTemplates
    .filter((t) => templateValues.includes(t.value) && !existingTitles.has(t.label.toLowerCase()))
    .map((t) => ({ user_id: userId, title: t.label, category: t.category }));
  if (rows.length === 0) return;
  const { error } = await supabase.from("wellness_goals").insert(rows);
  if (error) throw new Error(`Failed to save goals: ${error.message}`);
}
