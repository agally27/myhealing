import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { StepPlayer } from "@/features/studios/components/step-player";
import { getYogaActivity } from "@/features/studios/server/service";
import { instructionSteps } from "@/features/studios/timer";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Yoga practice" };

export default function YogaPracticePage({ params }: PageProps<"/explore/yoga/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Practice params={params} />
    </Suspense>
  );
}

async function Practice({ params }: Pick<PageProps<"/explore/yoga/[slug]">, "params">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  await requireMember();
  const supabase = await createSupabaseServerClient();
  const practice = await getYogaActivity(supabase, slug);
  if (!practice) notFound();
  const steps = instructionSteps(practice.instructions).map((body) => ({ body }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Yoga · about ${practice.duration_minutes} min`}
        title={practice.title}
        description={practice.summary}
      />
      <Card>
        <CardContent className="pt-6">
          <StepPlayer
            steps={steps}
            studio="yoga"
            practice={practice.slug}
            allowHoldChoice
            startLabel="Start practice"
          />
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Move gently and never into pain. If something hurts, ease off or skip that step.
      </p>
    </div>
  );
}
