import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { aiConfig } from "./config";
import { AiError, aiError } from "./errors";
import { type AiRequestKind, claimAiRequest, completeAiRequest } from "./ledger";
import { getAiProvider } from "./provider";
import type { GenerateObjectArgs } from "./types";

/**
 * Run one structured AI request: check the member's allowance, record which
 * data scopes are shared, call the model, and record the outcome.
 */
export async function runStructured<T>(
  supabase: SupabaseServerClient,
  kind: AiRequestKind,
  scopes: string[],
  args: GenerateObjectArgs<T>,
): Promise<T> {
  const provider = getAiProvider();
  const config = aiConfig();
  if (!provider || config.status !== "ready") throw aiError("unconfigured");
  const requestId = await claimAiRequest(supabase, kind, scopes, config.dailyLimit);
  try {
    const result = await provider.generateObject(args);
    await completeAiRequest(supabase, requestId, "completed", result);
    return result.data;
  } catch (error) {
    const refused = error instanceof AiError && error.code === "refused";
    await completeAiRequest(supabase, requestId, refused ? "refused" : "failed");
    if (!(error instanceof AiError)) console.error(`[ai] ${kind} request failed`, error);
    throw error instanceof AiError ? error : aiError("unavailable");
  }
}
