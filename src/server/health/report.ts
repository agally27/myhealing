import "server-only";
import { publicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/server/db/admin";
import { type Check, configChecks, migrationCheck, overall } from "./checks";

/** Can the server reach the database with its secret key, and is the schema current? */
export async function databaseCheck(): Promise<Check> {
  try {
    const { data, error } = await createSupabaseAdminClient().rpc("applied_migration");
    if (error) return { name: "migrations", status: "fail", detail: `Database check failed: ${error.message}` };
    return migrationCheck(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return { name: "migrations", status: "fail", detail: `Database unreachable: ${message}` };
  }
}

export async function systemReport() {
  const checks = [...configChecks(process.env, publicEnv.NEXT_PUBLIC_SITE_URL), await databaseCheck()];
  return { status: overall(checks), checks, checkedAt: new Date().toISOString() };
}
