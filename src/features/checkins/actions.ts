"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { checkinSchema } from "./schemas";
import { upsertCheckin } from "./server/service";

export async function saveCheckinAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = checkinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please answer mood, energy and stress.", z.flattenError(parsed.error).fieldErrors);

  const { user, profile } = await requireMember();
  // "Today" is always computed on the server in the member's own timezone.
  const today = localDateKey(new Date(), profile.timezone);

  try {
    const supabase = await createSupabaseServerClient();
    await upsertCheckin(supabase, user.id, today, parsed.data);
  } catch (err) {
    console.error("[checkins] save failed", err);
    return fail("We couldn't save your check-in. Please try again.");
  }

  refresh();
  return { ok: true, message: "Check-in saved. Thank you for pausing to notice." };
}
