"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { MAX_GLASSES } from "./guidance";
import { setGlasses } from "./server/service";

const schema = z.object({ glasses: z.coerce.number().int().min(0).max(MAX_GLASSES) });

export async function setGlassesAction(formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid number of glasses.");
  const { user, profile } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await setGlasses(supabase, user.id, localDateKey(new Date(), profile.timezone), parsed.data.glasses);
  } catch (err) {
    console.error("[hydration] save failed", err);
    return fail("We couldn't save that. Please try again.");
  }
  refresh();
  return { ok: true };
}
