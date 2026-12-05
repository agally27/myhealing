import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Checks `Authorization: Bearer $CRON_SECRET` in constant time. Used by the
 * scheduled ingest (Vercel Cron sends it) and the detailed health report.
 */
export function cronSecretAuth(request: Request): "unconfigured" | boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return "unconfigured";
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
