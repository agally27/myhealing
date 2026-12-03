"use server";

import { refresh } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { dashboardSectionsSchema } from "@/features/preferences/schemas";
import { updatePreferences } from "@/features/preferences/server/service";
import { requireUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { hiddenFromVisible } from "./sections";

export async function saveDashboardSectionsAction(formData: FormData): Promise<ActionResult> {
  const parsed = dashboardSectionsSchema.safeParse({ visible: formData.getAll("visible") });
  if (!parsed.success) return fail("Invalid selection.");
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  try {
    await updatePreferences(supabase, user.id, { dashboard_hidden_sections: hiddenFromVisible(parsed.data.visible) });
  } catch (err) {
    console.error("[dashboard] save failed", err);
    return fail("We couldn't save your layout. Please try again.");
  }
  refresh();
  return { ok: true };
}
