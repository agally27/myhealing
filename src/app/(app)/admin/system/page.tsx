import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { requireAdminPage } from "@/features/admin/server/guard";
import { createSupabaseServerClient } from "@/server/db/server";
import { systemReport } from "@/server/health/report";

export const metadata: Metadata = { title: "System" };

export default function SystemPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="System"
        description="Whether this deployment is set up correctly, and a log of sensitive actions. Secret values are never shown."
      />
      <Suspense fallback={<PageSkeleton />}>
        <System />
      </Suspense>
    </div>
  );
}

const icons = {
  ok: { Icon: CircleCheck, className: "text-primary", label: "OK" },
  warn: { Icon: TriangleAlert, className: "text-warm-foreground", label: "Check" },
  fail: { Icon: CircleAlert, className: "text-destructive", label: "Problem" },
};

const checkNames: Record<string, string> = {
  environment: "Environment",
  site_url: "Site address",
  supabase: "Database connection",
  cron_secret: "Scheduled jobs",
  ai: "AI companion",
  embeddings: "Content grounding",
  spotify: "Spotify search",
  migrations: "Database version",
};

async function System() {
  await requireAdminPage();
  const supabase = await createSupabaseServerClient();
  const [report, audit] = await Promise.all([
    systemReport(),
    supabase
      .from("audit_log")
      .select("id, action, entity, entity_id, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  return (
    <div className="space-y-8">
      <section aria-labelledby="readiness" className="space-y-3">
        <h2 id="readiness" className="font-heading text-2xl">
          Readiness
        </h2>
        <ul className="divide-y divide-border rounded-(--radius) border border-border bg-card" data-testid="readiness">
          {report.checks.map((c) => {
            const { Icon, className, label } = icons[c.status];
            return (
              <li key={c.name} className="flex gap-3 px-4 py-3">
                <Icon className={`mt-0.5 size-5 shrink-0 ${className}`} aria-label={label} role="img" />
                <div className="min-w-0">
                  <p className="font-semibold">{checkNames[c.name] ?? c.name}</p>
                  <p className="text-sm break-words text-muted-foreground">{c.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="audit" className="space-y-3">
        <h2 id="audit" className="font-heading text-2xl">
          Recent activity
        </h2>
        <p className="text-sm text-muted-foreground">
          The last 50 sensitive actions (role changes, publishing, deletions, scheduled fetches). Entries record ids,
          never personal content.
        </p>
        <div className="overflow-x-auto rounded-(--radius) border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-semibold">When</th>
                <th className="px-4 py-2 font-semibold">Action</th>
                <th className="px-4 py-2 font-semibold">What</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(audit.data ?? []).map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {new Date(a.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td className="px-4 py-2">{a.action}</td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {a.entity ?? ""} {a.entity_id ? a.entity_id.slice(0, 8) : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
