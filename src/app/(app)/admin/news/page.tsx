import { Newspaper } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { NewsItemControls } from "@/features/admin/components/news-item-controls";
import { requireEditorPage } from "@/features/admin/server/guard";
import { formatDay, studyTypeLabels } from "@/features/discovery/options";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "News review" };

export default function NewsReviewPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="News review"
        description="New items from sources that aren’t set to auto-publish wait here. Publish the ones worth sharing; hide the rest."
      />
      <Suspense fallback={<PageSkeleton />}>
        <NewsReview />
      </Suspense>
    </div>
  );
}

async function NewsReview() {
  await requireEditorPage();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("news_items")
    .select("id, title, summary, url, published_at, kind, study_type, journal, status, source:news_sources(name)")
    .eq("status", "draft")
    .order("published_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  if (!data.length) {
    return (
      <EmptyState icon={Newspaper} title="Nothing waiting" description="New items appear here after the daily fetch." />
    );
  }
  return (
    <ul className="space-y-3">
      {data.map((item) => (
        <li key={item.id} className="space-y-2 rounded-(--radius) border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="rounded-full">
              {item.kind === "research" ? (studyTypeLabels[item.study_type ?? "other"] ?? "Research") : "News"}
            </Badge>
            <span>{item.source?.name}</span>
            <span>· {formatDay(item.published_at)}</span>
          </div>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="block font-semibold hover:underline">
            {item.title}
          </a>
          {item.summary ? <p className="line-clamp-3 text-sm text-muted-foreground">{item.summary}</p> : null}
          <NewsItemControls id={item.id} status={item.status} title={item.title} />
        </li>
      ))}
    </ul>
  );
}
