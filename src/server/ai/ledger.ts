import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { aiError } from "./errors";
import type { Usage } from "./types";

export type AiRequestKind = "chat" | "insight" | "recommendation" | "programme" | "meal_plan";

/**
 * Claim one unit of the member's rolling 24-hour allowance and record which
 * data scopes the request will use. Atomic in the database (see
 * claim_ai_request), so parallel requests can't exceed the limit.
 */
export async function claimAiRequest(
  supabase: SupabaseServerClient,
  kind: AiRequestKind,
  scopes: string[],
  dailyLimit: number,
): Promise<string> {
  const { data, error } = await supabase.rpc("claim_ai_request", {
    p_kind: kind,
    p_scopes: scopes,
    p_daily_limit: dailyLimit,
  });
  if (error) {
    if (error.hint === "ai_rate_limited") throw aiError("rate_limited");
    throw new Error(`Failed to record AI request: ${error.message}`);
  }
  return data;
}

export async function completeAiRequest(
  supabase: SupabaseServerClient,
  id: string,
  status: "completed" | "failed" | "refused",
  result?: { model: string; usage: Usage },
) {
  const { error } = await supabase.rpc("complete_ai_request", {
    p_id: id,
    p_status: status,
    p_model: result?.model ?? null,
    p_input_tokens: result?.usage.inputTokens ?? null,
    p_output_tokens: result?.usage.outputTokens ?? null,
  } as never);
  if (error) console.error("[ai] failed to complete request record", error.message);
}

/** How many AI requests the member has made in the last 24 hours. */
export async function usedInLastDay(supabase: SupabaseServerClient, userId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("ai_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gt("created_at", since);
  if (error) throw new Error(`Failed to load AI usage: ${error.message}`);
  return count ?? 0;
}
