"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { deleteAccountCompletely } from "@/server/account-deletion";
import { writeAuditLog } from "@/server/audit";
import { requireUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { deleteAccountSchema } from "./schemas";

/**
 * Permanently delete the signed-in member's account. Deleting the auth user
 * cascades to every personal table (ON DELETE CASCADE). The user id is taken
 * from the verified session — never from the request body.
 */
export async function deleteAccountAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = deleteAccountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please confirm to continue.", z.flattenError(parsed.error).fieldErrors);

  const user = await requireUser();
  try {
    await deleteAccountCompletely(user.id);
  } catch (err) {
    console.error("[account] delete failed", err);
    return fail("We couldn't delete your account just now. Please try again or contact support.");
  }

  await writeAuditLog({ actorId: user.id, action: "account.deleted", entity: "user", entityId: user.id });

  // Clear the (now invalid) session cookies.
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);

  redirect("/?account=deleted");
}
