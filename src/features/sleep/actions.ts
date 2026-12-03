"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { addDays, localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { sleepSchema } from "./schemas";
import { deleteSleep, upsertSleep } from "./server/service";

export async function saveSleepAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = sleepSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the details.", z.flattenError(parsed.error).fieldErrors);
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  if (parsed.data.sleepDate > today || parsed.data.sleepDate < addDays(today, -60)) {
    return fail("Choose a night within the last two months.", { sleepDate: ["Choose a recent night"] });
  }
  try {
    const supabase = await createSupabaseServerClient();
    await upsertSleep(supabase, user.id, parsed.data);
  } catch (err) {
    console.error("[sleep] save failed", err);
    return fail("We couldn't save that. Please try again.");
  }
  refresh();
  return { ok: true, message: "Sleep logged." };
}

export async function deleteSleepAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteSleep(supabase, user.id, parsed.data.id);
  } catch (err) {
    console.error("[sleep] delete failed", err);
    return fail("We couldn't delete that. Please try again.");
  }
  refresh();
  return { ok: true, message: "Sleep record deleted." };
}
