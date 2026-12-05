import "server-only";
import { createSupabaseAdminClient } from "@/server/db/admin";
import { removeUserStorage } from "@/server/storage-cleanup";

/**
 * Permanently delete an account: private storage first (not covered by the
 * database cascade), then the auth user, which cascades to every personal
 * table. Callers must have authorised the deletion.
 */
export async function deleteAccountCompletely(userId: string) {
  const admin = createSupabaseAdminClient();
  await removeUserStorage(admin, userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Delete user failed: ${error.message}`);
}
