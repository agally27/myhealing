"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { writeAuditLog } from "@/server/audit";
import { requireUser } from "@/server/auth/session";
import { createSupabaseAdminClient } from "@/server/db/admin";
import { createSupabaseServerClient } from "@/server/db/server";
import { removeUserStorage } from "@/server/storage-cleanup";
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
  const admin = createSupabaseAdminClient();

  // Storage objects are not covered by the cascade, so remove them first.
  try {
    await removeUserStorage(admin, user.id);
  } catch (err) {
    console.error("[account] storage cleanup failed", err);
    return fail("We couldn't delete your account just now. Please try again or contact support.");
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete failed", error.message);
    return fail("We couldn't delete your account just now. Please try again or contact support.");
  }

  await writeAuditLog({ actorId: user.id, action: "account.deleted", entity: "user", entityId: user.id });

  // Clear the (now invalid) session cookies.
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);

  redirect("/?account=deleted");
}
