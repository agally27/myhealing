import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { PodcastArtwork } from "@/features/discovery/components/podcast-artwork";
import { PodcastEditorControls } from "@/features/discovery/components/podcast-editor-controls";
import { PodcastFinder } from "@/features/discovery/components/podcast-finder";
import { formatDay } from "@/features/discovery/options";
import { listAllPodcasts } from "@/features/discovery/server/service";
import { podcastPath } from "@/lib/routes";
import { hasRole, requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Manage podcasts" };

export default function ManagePodcastsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ManagePodcasts />
    </Suspense>
  );
}

async function ManagePodcasts() {
  await requireMember();
  if (!(await hasRole("editor"))) notFound();
  const supabase = await createSupabaseServerClient();
  const podcasts = await listAllPodcasts(supabase);
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Editors"
        title="Manage podcasts"
        description="Search Apple Podcasts and Spotify, add shows as drafts, then publish the ones you’d recommend. Only details and links are stored; members listen on Apple or Spotify."
      />
      <section aria-labelledby="our-podcasts" className="space-y-3">
        <h2 id="our-podcasts" className="font-heading text-xl">
          Our podcasts
        </h2>
        {podcasts.length === 0 ? (
          <p className="text-sm text-muted-foreground">None added yet. Search below to add the first.</p>
        ) : (
          <ul className="space-y-3">
            {podcasts.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <PodcastArtwork src={p.artwork_url} size={56} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.status === "published" ? (
                      <Link href={podcastPath(p.id)} className="font-semibold hover:underline">
                        {p.title}
                      </Link>
                    ) : (
                      <span className="font-semibold">{p.title}</span>
                    )}
                    <Badge variant={p.status === "published" ? "default" : "secondary"} className="rounded-full">
                      {p.status === "published" ? "Published" : p.status === "draft" ? "Draft" : "Archived"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {p.provider === "apple" ? "Apple Podcasts" : "Spotify"}
                    {p.episodes_refreshed_at ? ` · episodes updated ${formatDay(p.episodes_refreshed_at)}` : ""}
                  </p>
                  {p.refresh_error ? (
                    <p className="text-xs text-destructive">Last update failed: {p.refresh_error}</p>
                  ) : null}
                </div>
                <PodcastEditorControls id={p.id} title={p.title} status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="find-podcasts" className="space-y-3">
        <h2 id="find-podcasts" className="font-heading text-xl">
          Find podcasts
        </h2>
        <PodcastFinder />
      </section>
    </div>
  );
}
