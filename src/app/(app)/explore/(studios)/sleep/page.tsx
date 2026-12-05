import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SoundscapePlayer } from "@/features/studios/components/soundscape-player";
import { StepPlayer } from "@/features/studios/components/step-player";
import { TrackList } from "@/features/studios/components/track-list";
import { WeekSummary } from "@/features/studios/components/week-summary";
import { listAudioTracks } from "@/features/studios/server/service";
import { windDownSteps } from "@/features/studios/wind-down";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Sleep" };

export default function SleepStudioPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Sleep"
        description="A gentle routine to help you unwind, and soft sounds that fade out on their own."
      />
      <Suspense fallback={<p className="h-5" />}>
        <WeekSummary studio="sleep" />
      </Suspense>
      <Card>
        <CardHeader>
          <CardTitle>Wind down (about 8 minutes)</CardTitle>
          <CardDescription>Each step moves on by itself, with a soft bell.</CardDescription>
        </CardHeader>
        <CardContent>
          <StepPlayer
            steps={windDownSteps}
            studio="sleep"
            practice="wind-down"
            startLabel="Start winding down"
            doneMessage="Sleep well."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sleep sounds</CardTitle>
          <CardDescription>Choose a sound and how long it should play. It fades out gently at the end.</CardDescription>
        </CardHeader>
        <CardContent>
          <SoundscapePlayer studio="sleep" defaultTimer="30" />
        </CardContent>
      </Card>
      <section aria-labelledby="sleep-recordings" className="space-y-3">
        <h2 id="sleep-recordings" className="font-heading text-xl">
          Sleep recordings
        </h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <Tracks />
        </Suspense>
      </section>
      <p className="text-sm text-muted-foreground">
        Keeping a sleep log can help you spot patterns.{" "}
        <Link href={routes.sleep} className="font-semibold text-primary hover:underline">
          Log last night’s sleep
        </Link>
        . If poor sleep goes on for weeks or affects your day, speak to your GP.
      </p>
    </div>
  );
}

async function Tracks() {
  await requireMember();
  const supabase = await createSupabaseServerClient();
  const tracks = await listAudioTracks(supabase, ["sleep"]);
  return <TrackList tracks={tracks} studio="sleep" emptyTitle="Sleep stories and recordings are on their way" />;
}
