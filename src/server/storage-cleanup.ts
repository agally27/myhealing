import "server-only";
import type { createSupabaseAdminClient } from "@/server/db/admin";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

/** Private buckets whose top-level folder is the owner's user id. */
const USER_BUCKETS = ["journal-media"] as const;

/**
 * Remove every object a user owns in private buckets. Storage is not covered
 * by the database cascade, so this runs before the auth user is deleted.
 * Layout: <bucket>/<user_id>/<sub-folder>/<file>.
 */
export async function removeUserStorage(admin: AdminClient, userId: string) {
  for (const bucket of USER_BUCKETS) {
    const store = admin.storage.from(bucket);
    const { data: folders, error } = await store.list(userId, { limit: 1000 });
    if (error) throw new Error(`List ${bucket} failed: ${error.message}`);
    const paths: string[] = [];
    for (const item of folders) {
      if (item.id) {
        paths.push(`${userId}/${item.name}`); // a file directly in the user folder
        continue;
      }
      const { data: files, error: listError } = await store.list(`${userId}/${item.name}`, { limit: 1000 });
      if (listError) throw new Error(`List ${bucket} failed: ${listError.message}`);
      paths.push(...files.filter((f) => f.id).map((f) => `${userId}/${item.name}/${f.name}`));
    }
    for (let i = 0; i < paths.length; i += 100) {
      const { error: removeError } = await store.remove(paths.slice(i, i + 100));
      if (removeError) throw new Error(`Remove ${bucket} failed: ${removeError.message}`);
    }
  }
}
