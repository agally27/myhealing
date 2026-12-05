import { writeAuditLog } from "@/server/audit";
import { createSupabaseAdminClient } from "@/server/db/admin";
import { runIngest } from "@/server/integrations/ingest";
import { cronSecretAuth } from "@/server/secret-header";

/**
 * Scheduled ingest (Vercel Cron, see vercel.json). Vercel sends
 * `Authorization: Bearer $CRON_SECRET`; anything else is refused.
 */
export async function GET(request: Request) {
  const auth = cronSecretAuth(request);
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
