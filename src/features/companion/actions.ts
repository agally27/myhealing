"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { type ActionResult, fail } from "@/lib/action-result";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { getAiPermissions } from "@/features/preferences/server/service";
import { localDateKey } from "@/lib/dates";
import { AiError } from "@/server/ai/errors";
import { INSIGHT_SYSTEM } from "@/server/ai/prompts";
import { aiStatus } from "@/server/ai/provider";
import { runStructured } from "@/server/ai/run";
import {
  INSIGHT_MIN_ENTRIES,
  formatEntriesForInsight,
  insightSchema,
  normaliseInsight,
  simulatedInsight,
} from "./insights";
import { deleteInsight, loadEntriesForInsight, saveInsight } from "./server/insights";
import { deleteConversation } from "./server/service";

const idSchema = z.object({ conversationId: z.uuid() });

export async function deleteConversationAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteConversation(supabase, user.id, parsed.data.conversationId);
  } catch (err) {
    console.error("[companion] delete failed", err);
    return fail("We couldn't delete that conversation. Please try again.");
  }
  revalidatePath(routes.companion, "layout");
  redirect(routes.companion);
}

/** Reflect on the last 14 days of non-private journal entries (requires journal permission). */
export async function generateInsightAction(): Promise<ActionResult> {
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  try {
    const supabase = await createSupabaseServerClient();
    const permissions = await getAiPermissions(supabase, user.id);
    if (!permissions.allow_journal) {
      return fail("Reflections need permission to read your journal. You can turn this on in Privacy & AI.");
    }
    const { from, entries } = await loadEntriesForInsight(supabase, user.id, today);
    if (entries.length < INSIGHT_MIN_ENTRIES) {
      return fail(`Write at least ${INSIGHT_MIN_ENTRIES} non-private entries in the last two weeks first.`);
    }
    const raw = await runStructured(supabase, "insight", ["journal"], {
      system: { stable: INSIGHT_SYSTEM },
      prompt: `Here are my journal entries from ${from} to ${today}. Reflect gently on the themes you notice.\n\n${formatEntriesForInsight(entries)}`,
      schema: insightSchema,
      maxTokens: 8000,
      simulate: () => simulatedInsight(entries.length),
    });
    const status = aiStatus();
    await saveInsight(
      supabase,
      user.id,
      { ...normaliseInsight(raw), simulated: status.available && status.simulated ? true : undefined },
      { from, to: today },
      entries.length,
    );
  } catch (err) {
    if (err instanceof AiError) return fail(err.message);
    console.error("[companion] insight failed", err);
    return fail("We couldn't prepare a reflection. Please try again.");
  }
  revalidatePath(routes.companionReflections);
  return { ok: true, message: "Your reflection is ready." };
}

const insightIdSchema = z.object({ insightId: z.uuid() });

export async function deleteInsightAction(formData: FormData): Promise<ActionResult> {
  const parsed = insightIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteInsight(supabase, user.id, parsed.data.insightId);
  } catch (err) {
    console.error("[companion] delete insight failed", err);
    return fail("We couldn't delete that reflection. Please try again.");
  }
  revalidatePath(routes.companionReflections);
  return { ok: true, message: "Reflection deleted." };
}
