import { timingSafeEqual } from "node:crypto";
import { writeAuditLog } from "@/server/audit";
import { createSupabaseAdminClient } from "@/server/db/admin";
import { runIngest } from "@/server/integrations/ingest";

/**
 * Scheduled ingest (Vercel Cron, see vercel.json). Vercel sends
 * `Authorization: Bearer $CRON_SECRET`; anything else is refused.
 */
function authorised(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return "unconfigured" as const;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  const auth = authorised(request);
  if (auth === "unconfigured") {
    return Response.json({ error: "Scheduled ingest is not configured (CRON_SECRET)." }, { status: 503 });
  }
  if (!auth) return Response.json({ error: "Unauthorised" }, { status: 401 });

  const summary = await runIngest(createSupabaseAdminClient(), fetch);
  await writeAuditLog({
    actorId: null,
    action: "discovery.ingest",
    metadata: {
      sources: summary.sources.map((s) => ({ name: s.name, status: s.status, added: s.added })),
      podcasts: summary.podcasts.length,
      pruned: summary.pruned,
    },
  });
  return Response.json(summary, { headers: { "cache-control": "no-store" } });
}
