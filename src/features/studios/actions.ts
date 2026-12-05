"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail } from "@/lib/action-result";
import { localDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { practiceLogSchema } from "./schemas";
import { recordPractice } from "./server/service";
import { MIN_LOGGED_SECONDS } from "./timer";

/** Save a finished (or stopped) studio session. Under a minute isn't saved. */
export async function logPracticeAction(input: unknown): Promise<ActionResult> {
  const parsed = practiceLogSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid session.");
  if (parsed.data.completedSeconds < MIN_LOGGED_SECONDS) return { ok: true };
  const { user, profile } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await recordPractice(supabase, user.id, localDateKey(new Date(), profile.timezone), parsed.data);
  } catch (err) {
    console.error("[studios] log failed", err);
    return fail("We couldn't save this session to your progress.");
  }
  revalidatePath(routes.explore, "layout");
  revalidatePath(routes.progress);
  return { ok: true, message: "Saved to your progress." };
}
