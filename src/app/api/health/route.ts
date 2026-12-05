import { databaseCheck, systemReport } from "@/server/health/report";
import { cronSecretAuth } from "@/server/secret-header";

/**
 * Health check.
 * - Anyone: `{ status }`, which only says whether the database is reachable and
 *   up to date (503 if not).
 * - With `Authorization: Bearer $CRON_SECRET`: the full readiness report. It
 *   says which settings are present, never their values.
 */
export async function GET(request: Request) {
  const headers = { "cache-control": "no-store" };
  if (cronSecretAuth(request) === true) {
    const report = await systemReport();
    return Response.json(report, { status: report.status === "fail" ? 503 : 200, headers });
  }
  const db = await databaseCheck();
  const status = db.status === "fail" ? "unavailable" : "ok";
  return Response.json({ status }, { status: status === "ok" ? 200 : 503, headers });
}
