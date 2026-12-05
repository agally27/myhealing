import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/shared/action-button";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { RichText } from "@/features/discovery/components/rich-text";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { joinChallengeAction, leaveChallengeAction } from "@/features/engagement/actions";
import { ChallengeDayCard } from "@/features/engagement/components/challenge-day";
import { challengeProgress, challengeThemes, labelOf } from "@/features/engagement/options";
import { currentEnrolment, getChallenge, listEnrolments } from "@/features/engagement/server/service";
import { formatDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Challenge" };

export default function ChallengePage({ params }: PageProps<"/explore/challenges/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Challenge params={params} />
    </Suspense>
  );
}

async function Challenge({ params }: Pick<PageProps<"/explore/challenges/[slug]">, "params">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const challenge = await getChallenge(supabase, slug);
  if (!challenge) notFound();
  const run = currentEnrolment(await listEnrolments(supabase, user.id, challenge.id));
  const doneByDay = new Map((run?.checkins ?? []).map((k) => [k.day_number, k]));
  const progress = challengeProgress(challenge.duration_days, [...doneByDay.keys()]);
  const active = run?.status === "active";

  return (
    <article className="max-w-2xl space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="rounded-full">
            {labelOf(challengeThemes, challenge.theme)}
          </Badge>
          <span className="text-sm text-muted-foreground">{challenge.duration_days} days</span>
        </div>
        <h1 className="text-3xl leading-tight sm:text-4xl">{challenge.title}</h1>
        <p className="text-lg text-muted-foreground">{challenge.summary}</p>
      </header>

      <section aria-label="Your progress" className="space-y-3 rounded-(--radius) border border-border bg-card p-5">
        {!run ? (
          <>
            <p className="text-sm">
              Join to keep track of the days you’ve done. There’s no deadline and no streak to keep.
            </p>
            <ActionButton action={joinChallengeAction} fields={{ challengeId: challenge.id }}>
              Join this challenge
            </ActionButton>
          </>
        ) : (
          <>
            <p className="font-semibold" data-testid="challenge-progress">
              {run.status === "completed"
                ? `Completed on ${formatDateKey(run.completed_at!.slice(0, 10))}. Well done.`
                : `${progress.done} of ${progress.total} days done`}
            </p>
            <Progress value={(progress.done / progress.total) * 100} aria-label="Days done" />
            <p className="text-sm text-muted-foreground">
              {run.status === "left"
                ? "You paused this challenge. Your progress is kept."
                : run.status === "completed"
                  ? "You can start again whenever you like."
                  : progress.next
                    ? `Next up: day ${progress.next}. Missed a day? Nothing resets: just pick up where you left off.`
                    : null}
            </p>
            <div className="flex flex-wrap gap-2">
              {run.status === "left" ? (
                <ActionButton action={joinChallengeAction} fields={{ challengeId: challenge.id }}>
                  Carry on
                </ActionButton>
              ) : null}
              {run.status === "completed" ? (
                <ActionButton variant="outline" action={joinChallengeAction} fields={{ challengeId: challenge.id }}>
                  Start again
                </ActionButton>
              ) : null}
              {active ? (
                <ActionButton variant="ghost" action={leaveChallengeAction} fields={{ id: run.id }}>
                  Pause challenge
                </ActionButton>
              ) : null}
            </div>
          </>
        )}
      </section>

      <RichText text={challenge.description} />

      <section aria-labelledby="days-heading" className="space-y-4">
        <h2 id="days-heading" className="font-heading text-2xl">
          The days
        </h2>
        <ol className="space-y-3">
          {challenge.days.map((day) => {
            const done = doneByDay.get(day.day_number);
            return (
              <ChallengeDayCard
                key={day.day_number}
                day={day}
                enrolmentId={run?.id ?? null}
                done={done ? { done_on: done.done_on, note: done.note } : null}
                isNext={active && progress.next === day.day_number}
                canCheckIn={active || (run?.status === "completed" && Boolean(done))}
              />
            );
          })}
        </ol>
      </section>
    </article>
  );
}
