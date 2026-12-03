import { ArrowLeft, Clock, Sun, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { AddToTodayButton, SaveActivityButton } from "@/features/journey/components/activity-actions";
import { categoryLabel, energyLabels, type Energy } from "@/features/journey/catalogue";
import { getPublishedActivity, listSavedActivityIds } from "@/features/journey/server/service";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Activity" };

const timeLabels: Record<string, string> = {
  morning: "Mornings",
  midday: "Middle of the day",
  evening: "Evenings",
  any: "Any time",
};

export default function ActivityPage({ params }: PageProps<"/journey/activities/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ActivityDetail params={params} />
    </Suspense>
  );
}

async function ActivityDetail({ params }: Pick<PageProps<"/journey/activities/[slug]">, "params">) {
  const { slug } = await params;
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [activity, savedIds] = await Promise.all([
    getPublishedActivity(supabase, slug),
    listSavedActivityIds(supabase, user.id),
  ]);
  if (!activity) notFound();
  const steps = activity.instructions.split("\n").filter((s) => s.trim());

  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <Link
        href={routes.activities}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All activities
      </Link>
      <header className="space-y-3">
        <p className="text-sm font-semibold text-warm-foreground">{categoryLabel(activity.category)}</p>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl leading-tight sm:text-4xl">{activity.title}</h1>
          <SaveActivityButton activityId={activity.id} title={activity.title} saved={savedIds.has(activity.id)} />
        </div>
        <p className="text-lg text-muted-foreground">{activity.summary}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden="true" /> {activity.duration_minutes} minutes
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Zap className="size-4" aria-hidden="true" />{" "}
            {energyLabels[activity.energy_required as Energy] ?? activity.energy_required}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Sun className="size-4" aria-hidden="true" /> {timeLabels[activity.best_time] ?? activity.best_time}
          </li>
        </ul>
      </header>
      <section aria-labelledby="how-title" className="space-y-3 rounded-(--radius) bg-surface-sage p-5 sm:p-6">
        <h2 id="how-title" className="text-xl">
          How to do it
        </h2>
        <ol className="list-decimal space-y-2 pl-5">
          {steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
      <AddToTodayButton activityId={activity.id} size="default" />
      <p className="text-xs text-muted-foreground">
        Listen to your body and stop if anything feels uncomfortable. If you have a health condition, check with a
        healthcare professional before trying new exercises.
      </p>
    </article>
  );
}
