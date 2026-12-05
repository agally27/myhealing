import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { MeditationTimer } from "@/features/studios/components/meditation-timer";
import { TrackList } from "@/features/studios/components/track-list";
import { WeekSummary } from "@/features/studios/components/week-summary";
import { listAudioTracks } from "@/features/studios/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Meditate" };

export default function MeditatePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Meditate"
        description="Sit comfortably, let your eyes close or rest softly, and come back to your breath whenever your mind wanders. That coming back is the practice."
      />
      <Suspense fallback={<p className="h-5" />}>
        <WeekSummary studio="meditation" />
      </Suspense>
      <Card>
        <CardContent className="pt-6">
          <MeditationTimer />
        </CardContent>
      </Card>
      <section aria-labelledby="guided-meditations" className="space-y-3">
        <h2 id="guided-meditations" className="font-heading text-xl">
          Guided meditations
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
  const tracks = await listAudioTracks(supabase, ["meditation"]);
  return <TrackList tracks={tracks} studio="meditation" emptyTitle="Guided recordings are on their way" />;
}
