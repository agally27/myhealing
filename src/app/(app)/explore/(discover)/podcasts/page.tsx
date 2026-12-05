import { Mic, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { PodcastArtwork } from "@/features/discovery/components/podcast-artwork";
import { SaveButton } from "@/features/discovery/components/save-button";
import { listPodcasts, savedIds } from "@/features/discovery/server/service";
import { podcastPath, routes } from "@/lib/routes";
import { hasRole, requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Podcasts" };

export default function PodcastsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Podcasts"
        description="Wellbeing podcasts our editors recommend. Episodes open in Apple Podcasts or Spotify."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Podcasts />
      </Suspense>
    </div>
  );
}

async function Podcasts() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [podcasts, saved, editor] = await Promise.all([
    listPodcasts(supabase),
    savedIds(supabase, user.id, "podcast"),
    hasRole("editor"),
  ]);
  return (
    <div className="space-y-6">
      {editor ? (
        <Button asChild variant="secondary">
          <Link href={routes.podcastFinder}>
            <Settings2 aria-hidden="true" /> Manage podcasts
          </Link>
        </Button>
      ) : null}
      {podcasts.length === 0 ? (
        <EmptyState
          icon={Mic}
          title="Podcast picks are coming"
          description="Our editors are listening and choosing. Recommended podcasts will appear here."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {podcasts.map((p) => (
            <li key={p.id} className="flex gap-4 rounded-(--radius) border border-border bg-card p-4">
              <PodcastArtwork src={p.artwork_url} size={88} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <Link href={podcastPath(p.id)} className="font-semibold hover:underline">
                    {p.title}
                  </Link>
                  <SaveButton contentType="podcast" contentId={p.id} title={p.title} saved={saved.has(p.id)} />
                </div>
                {p.publisher ? <p className="text-sm text-muted-foreground">{p.publisher}</p> : null}
                {p.editor_note ? <p className="line-clamp-2 text-sm">{p.editor_note}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
