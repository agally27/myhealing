import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { SoundscapePlayer } from "@/features/studios/components/soundscape-player";
import { TrackList } from "@/features/studios/components/track-list";
import { WeekSummary } from "@/features/studios/components/week-summary";
import { listAudioTracks } from "@/features/studios/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Sounds" };

export default function SoundsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Sounds"
        description="Steady, soothing sound to help you focus, rest or mask background noise."
      />
      <Suspense fallback={<p className="h-5" />}>
        <WeekSummary studio="sound" />
      </Suspense>
      <Card>
        <CardContent className="pt-6">
          <SoundscapePlayer studio="sound" />
        </CardContent>
      </Card>
      <section aria-labelledby="sound-recordings" className="space-y-3">
        <h2 id="sound-recordings" className="font-heading text-xl">
          Recordings
        </h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <Tracks />
        </Suspense>
      </section>
    </div>
  );
}

async function Tracks() {
  await requireMember();
  const supabase = await createSupabaseServerClient();
  const tracks = await listAudioTracks(supabase, ["sound"]);
  return <TrackList tracks={tracks} studio="sound" emptyTitle="Nature recordings are on their way" />;
}
