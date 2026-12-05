import { BookOpen, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EvidenceBadge } from "@/features/discovery/components/evidence-badge";
import { SaveButton } from "@/features/discovery/components/save-button";
import { articleTopics, isOneOf, readingMinutes, topicLabels, type ArticleTopic } from "@/features/discovery/options";
import { listArticles, savedIds } from "@/features/discovery/server/service";
import { articlePath, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Healing library" };

export default function LibraryPage({ searchParams }: PageProps<"/explore/library">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Healing library"
        description="Articles reviewed before publishing, with their sources, and a clear note on how strong the evidence is."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function topicHref(topic: ArticleTopic | null, q: string) {
  const params = new URLSearchParams();
  if (topic) params.set("topic", topic);
  if (q) params.set("q", q);
  const query = params.toString();
  return query ? `${routes.library}?${query}` : routes.library;
}

async function Library({ searchParams }: Pick<PageProps<"/explore/library">, "searchParams">) {
  const params = await searchParams;
  const topic = isOneOf(articleTopics, params.topic) ? params.topic : null;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [articles, saved] = await Promise.all([
    listArticles(supabase, { topic, query: q || null }),
    savedIds(supabase, user.id, "article"),
  ]);
  const filtered = Boolean(topic || q);

  return (
    <div className="space-y-6">
      <form action={routes.library} role="search" className="flex gap-2">
        {topic ? <input type="hidden" name="topic" value={topic} /> : null}
        <label htmlFor="library-search" className="sr-only">
          Search the library
        </label>
        <Input
          id="library-search"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Search the library"
          className="h-11 rounded-xl bg-card"
        />
        <Button type="submit" variant="secondary" className="h-11">
          <Search aria-hidden="true" /> Search
        </Button>
      </form>

      <nav aria-label="Filter by topic" className="flex flex-wrap gap-2">
        {[null, ...articleTopics].map((t) => (
          <Link
            key={t ?? "all"}
            href={topicHref(t, q)}
            aria-current={topic === t ? "page" : undefined}
            className={cn(
              "rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
              topic === t && "border-primary bg-accent text-accent-foreground",
            )}
          >
            {t ? topicLabels[t] : "All"}
          </Link>
        ))}
      </nav>

      {articles.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={Search}
            title="Nothing matches that yet"
            description="Try another topic or different words."
            action={
              <Button asChild variant="secondary">
                <Link href={routes.library}>Show everything</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={BookOpen}
            title="The library is being written"
            description="Every article is checked by a reviewer and referenced before it appears here. The first ones are on their way."
          />
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {articles.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold tracking-wide text-warm-foreground uppercase">
                  {topicLabels[a.topic]} · {readingMinutes(a.body)} min read
                </p>
                <SaveButton contentType="article" contentId={a.id} title={a.title} saved={saved.has(a.id)} />
              </div>
              <Link href={articlePath(a.slug)} className="font-heading text-xl hover:underline">
                {a.title}
              </Link>
              <p className="text-sm text-muted-foreground">{a.summary}</p>
              {a.evidence_level ? <EvidenceBadge level={a.evidence_level} className="mt-auto self-start" /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
