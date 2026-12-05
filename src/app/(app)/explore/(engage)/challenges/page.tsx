import { Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { challengeProgress, challengeThemes, labelOf } from "@/features/engagement/options";
import { currentEnrolment, listChallenges, listEnrolments } from "@/features/engagement/server/service";
import { challengePath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Challenges" };

export default function ChallengesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Challenges"
        description="Short challenges with one small step a day. Go at your own pace: there are no streaks, and missing a day never resets anything."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Challenges />
      </Suspense>
    </div>
  );
}

async function Challenges() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [challenges, enrolments] = await Promise.all([listChallenges(supabase), listEnrolments(supabase, user.id)]);
  if (challenges.length === 0) {
    return (
      <EmptyState
        icon={Flag}
        title="Challenges are on their way"
        description="Our team is preparing the first challenges. Check back soon."
      />
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {challenges.map((c) => {
        const run = currentEnrolment(enrolments.filter((e) => e.challenge_id === c.id));
        const progress = run
          ? challengeProgress(
              c.duration_days,
              run.checkins.map((k) => k.day_number),
            )
          : null;
        return (
          <li key={c.id}>
            <Link
              href={challengePath(c.slug)}
              className="flex h-full flex-col gap-3 rounded-(--radius) border border-border bg-card p-5 transition-colors hover:bg-muted"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="rounded-full">
                  {labelOf(challengeThemes, c.theme)}
                </Badge>
                <span className="text-xs text-muted-foreground">{c.duration_days} days</span>
              </div>
              <span className="font-heading text-xl">{c.title}</span>
              <span className="text-sm text-muted-foreground">{c.summary}</span>
              {run && progress ? (
                <span className="mt-auto space-y-1.5">
                  <span className="block text-sm font-semibold">
                    {run.status === "completed"
                      ? "Completed"
                      : run.status === "left"
                        ? `Paused · ${progress.done} of ${progress.total} days`
                        : `${progress.done} of ${progress.total} days done`}
                  </span>
                  <Progress value={(progress.done / progress.total) * 100} aria-hidden="true" />
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
