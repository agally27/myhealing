import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { PodcastArtwork } from "@/features/discovery/components/podcast-artwork";
import { SaveButton } from "@/features/discovery/components/save-button";
import { formatDay, formatDuration } from "@/features/discovery/options";
import { getPodcast, savedIds } from "@/features/discovery/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Podcast" };

const providerName = { apple: "Apple Podcasts", spotify: "Spotify" } as Record<string, string>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PodcastPage({ params }: PageProps<"/explore/podcasts/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PodcastDetail params={params} />
    </Suspense>
  );
}

async function PodcastDetail({ params }: Pick<PageProps<"/explore/podcasts/[id]">, "params">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [podcast, saved] = await Promise.all([getPodcast(supabase, id), savedIds(supabase, user.id, "podcast")]);
  if (!podcast) notFound();
  const where = providerName[podcast.provider];

  return (
    <article className="space-y-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <PodcastArtwork src={podcast.artwork_url} size={160} />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-semibold tracking-wide text-warm-foreground uppercase">Podcast</p>
          <h1 className="font-heading text-3xl text-balance">{podcast.title}</h1>
          {podcast.publisher ? <p className="text-muted-foreground">{podcast.publisher}</p> : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild>
              <a href={podcast.external_url} target="_blank" rel="noopener noreferrer">
                Listen on {where} <ExternalLink aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Button>
            <SaveButton
              contentType="podcast"
              contentId={podcast.id}
              title={podcast.title}
              saved={saved.has(podcast.id)}
              withLabel
            />
          </div>
        </div>
      </header>
      {podcast.editor_note ? (
        <blockquote className="rounded-(--radius) bg-surface-sand p-4">
          <p className="text-xs font-semibold tracking-wide text-warm-foreground uppercase">Why we recommend it</p>
          <p className="mt-1">{podcast.editor_note}</p>
        </blockquote>
      ) : null}
      {podcast.description ? <p className="text-muted-foreground">{podcast.description}</p> : null}

      <section aria-labelledby="episodes-heading" className="space-y-3">
        <h2 id="episodes-heading" className="font-heading text-xl">
          Latest episodes
        </h2>
        {podcast.episodes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Episodes haven’t been fetched yet. You can find them all on {where}.
          </p>
        ) : (
          <ul className="space-y-3">
            {podcast.episodes.map((e) => (
              <li key={e.id} className="space-y-1 rounded-(--radius) border border-border bg-card p-4">
                <a
                  href={e.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1 font-semibold hover:underline"
                >
                  {e.title}
                  <ExternalLink className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="sr-only">(opens {where} in a new tab)</span>
                </a>
                <p className="text-xs text-muted-foreground">
                  {[e.published_at ? formatDay(e.published_at) : null, formatDuration(e.duration_seconds)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {e.summary ? <p className="line-clamp-2 text-sm text-muted-foreground">{e.summary}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-muted-foreground">
        Podcasts are made by others and may not reflect our views. Episode details come from {where}.
      </p>
    </article>
  );
}
