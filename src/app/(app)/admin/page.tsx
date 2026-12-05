import { CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { contentTypes } from "@/features/admin/content-types";
import { contentListPath } from "@/features/admin/nav";
import { requireEditorPage } from "@/features/admin/server/guard";
import { statusCounts } from "@/features/admin/server/content";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const staff = await requireEditorPage();
  const supabase = await createSupabaseServerClient();
  const [counts, newsDrafts, sources] = await Promise.all([
    Promise.all(contentTypes.map((t) => statusCounts(supabase, t))),
    supabase.from("news_items").select("id", { count: "exact", head: true }).eq("status", "draft"),
    supabase.from("news_sources").select("name, enabled, last_status"),
  ]);
  const failing = (sources.data ?? []).filter((s) => s.enabled && s.last_status === "error");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={staff.isAdmin ? "Administrator" : "Editor"}
        title="Content"
        description="Create, review and publish everything members see. Nothing reaches members until it’s published, and published items are archived rather than deleted."
      />
      {newsDrafts.count || failing.length ? (
        <ul className="space-y-2">
          {newsDrafts.count ? (
            <li>
              <Link
                href="/admin/news"
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold"
              >
                <CircleAlert className="size-4" aria-hidden="true" />
                {newsDrafts.count} news {newsDrafts.count === 1 ? "item is" : "items are"} waiting for review
              </Link>
            </li>
          ) : null}
          {failing.length ? (
            <li>
              <Link
                href={contentListPath("news-sources")}
                className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive"
              >
                <CircleAlert className="size-4" aria-hidden="true" />
                Last fetch failed for: {failing.map((s) => s.name).join(", ")}
              </Link>
            </li>
          ) : null}
        </ul>
      ) : null}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {contentTypes.map((t, i) => (
          <li key={t.key}>
            <Link
              href={contentListPath(t.key)}
              className="flex h-full flex-col gap-2 rounded-(--radius) border border-border bg-card p-5 transition-colors hover:bg-muted"
            >
              <span className="font-semibold">{t.label}</span>
              <span className="text-sm text-muted-foreground">
                {t.statusful
                  ? `${counts[i].published} published · ${counts[i].draft} draft · ${counts[i].archived} archived`
                  : `${(sources.data ?? []).filter((s) => s.enabled).length} enabled of ${(sources.data ?? []).length}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
