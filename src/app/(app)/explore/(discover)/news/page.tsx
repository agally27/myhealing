import { ExternalLink, Newspaper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { formatDay, studyTypeLabels, studyTypeNotes } from "@/features/discovery/options";
import { listNews } from "@/features/discovery/server/service";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Research & news" };

const tabs = [
  { kind: null, label: "All" },
  { kind: "research", label: "Research" },
  { kind: "news", label: "News" },
] as const;

export default function NewsPage({ searchParams }: PageProps<"/explore/news">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Research & news"
        description="Updates from sources our editors have chosen, labelled by type of study. We link to the original so you can read more."
      />
      <Suspense fallback={<PageSkeleton />}>
        <News searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function News({ searchParams }: Pick<PageProps<"/explore/news">, "searchParams">) {
  const params = await searchParams;
  const kind = params.kind === "news" || params.kind === "research" ? params.kind : null;
  await requireMember();
  const supabase = await createSupabaseServerClient();
  const items = await listNews(supabase, kind);

  return (
    <div className="space-y-6">
      <nav aria-label="Filter news" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.kind ? `${routes.news}?kind=${t.kind}` : routes.news}
            aria-current={kind === t.kind ? "page" : undefined}
            className={cn(
              "rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
              kind === t.kind && "border-primary bg-accent text-accent-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No updates yet"
          description="Our editors are choosing trusted sources. New research and news will appear here once they’re approved."
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="space-y-2 rounded-(--radius) border border-border bg-card p-5">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {item.kind === "research" && item.study_type ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-semibold",
                      item.study_type === "preprint"
                        ? "bg-warm/20 text-warm-foreground"
                        : "bg-accent text-accent-foreground",
                    )}
                  >
                    {studyTypeLabels[item.study_type]}
                  </span>
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 font-semibold">News</span>
                )}
                <span>{item.source?.name}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={item.published_at}>{formatDay(item.published_at)}</time>
              </p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="group inline-flex items-start gap-1 font-semibold text-foreground hover:underline"
              >
                {item.title}
                <ExternalLink className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">(opens {item.source?.name ?? "the source"} in a new tab)</span>
              </a>
              {item.summary ? <p className="line-clamp-3 text-sm text-muted-foreground">{item.summary}</p> : null}
              {item.kind === "research" && item.study_type ? (
                <p className="text-xs text-muted-foreground">
                  {[item.journal, studyTypeNotes[item.study_type]].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Headlines and summaries come from each source and haven’t been checked by us. A single study rarely settles a
        question. Talk to your GP before changing any treatment.
      </p>
    </div>
  );
}
