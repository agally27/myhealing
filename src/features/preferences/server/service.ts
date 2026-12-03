import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { TablesUpdate } from "@/types/database";
import type { AiPermissionScope } from "../options";
import { aiPermissionScopes } from "../options";

/** All functions take the user-scoped client, so RLS is always enforced. */

export async function getPreferences(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase.from("user_preferences").select("*").eq("user_id", userId).single();
  if (error) throw new Error(`Failed to load preferences: ${error.message}`);
  return data;
}

export async function updatePreferences(
  supabase: SupabaseServerClient,
  userId: string,
  patch: Omit<TablesUpdate<"user_preferences">, "user_id" | "created_at" | "updated_at">,
) {
  const { error } = await supabase.from("user_preferences").update(patch).eq("user_id", userId);
  if (error) throw new Error(`Failed to save preferences: ${error.message}`);
}

export async function updateProfile(
  supabase: SupabaseServerClient,
  userId: string,
  patch: Pick<TablesUpdate<"profiles">, "display_name" | "timezone" | "onboarding_completed_at">,
) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) throw new Error(`Failed to save profile: ${error.message}`);
}

export async function getAiPermissions(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase.from("ai_permissions").select("*").eq("user_id", userId).single();
  if (error) throw new Error(`Failed to load AI permissions: ${error.message}`);
  return data;
}

/** Replace the full set of granted scopes (anything not listed is revoked). */
export async function setAiPermissions(supabase: SupabaseServerClient, userId: string, granted: AiPermissionScope[]) {
  const patch = Object.fromEntries(aiPermissionScopes.map(({ value }) => [value, granted.includes(value)])) as Record<
    AiPermissionScope,
    boolean
  >;
  const { error } = await supabase.from("ai_permissions").update(patch).eq("user_id", userId);
  if (error) throw new Error(`Failed to save AI permissions: ${error.message}`);
}

export function grantedScopes(row: Record<AiPermissionScope, boolean>): AiPermissionScope[] {
  return aiPermissionScopes.map((s) => s.value).filter((scope) => row[scope]);
}
