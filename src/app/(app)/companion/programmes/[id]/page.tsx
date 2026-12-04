import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import {
  ArchiveProgrammeButton,
  DeleteProgrammeButton,
  StartProgrammeButton,
} from "@/features/companion/components/programme-controls";
import { programmeDayDate } from "@/features/companion/programmes";
import { getProgramme, programmeProgress } from "@/features/companion/server/programmes";
import { formatDateKey, localDateKey } from "@/lib/dates";
import { activityPath, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Programme" };

export default function ProgrammePage({ params }: PageProps<"/companion/programmes/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Programme params={params} />
    </Suspense>
  );
}

async function Programme({ params }: Pick<PageProps<"/companion/programmes/[id]">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, profile } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const programme = await getProgramme(supabase, user.id, id);
  if (!programme || programme.status === "archived") notFound();
  const today = localDateKey(new Date(), profile.timezone);
  const progress = programme.start_date ? await programmeProgress(supabase, user.id, id) : [];
  const doneDates = new Set(progress.filter((p) => p.status === "completed").map((p) => p.scheduled_date));
  const simulated = programme.title.startsWith("[Simulated]");

  return (
    <div className="space-y-6">
      <Link
        href={routes.companionProgrammes}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All programmes
      </Link>
      <PageHeader
        eyebrow={`${programme.duration_days}-day programme`}
        title={programme.title}
        description={programme.summary}
        actions={
          <div className="flex flex-wrap gap-2">
            {programme.status === "draft" ? <StartProgrammeButton programmeId={programme.id} /> : null}
            {programme.status === "active" ? <ArchiveProgrammeButton programmeId={programme.id} /> : null}
            <DeleteProgrammeButton programmeId={programme.id} />
          </div>
        }
      />
      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
        {simulated ? <Badge variant="secondary">Test mode</Badge> : null}
        {programme.focus ? <span>Focus: {programme.focus}</span> : null}
        {programme.start_date ? <span>· Started {formatDateKey(programme.start_date)}</span> : null}
      </div>
      <ol className="space-y-3">
        {programme.days.map((day) => {
          const date = programme.start_date ? programmeDayDate(programme.start_date, day.day_number) : null;
          const done = date ? doneDates.has(date) : false;
          const isToday = date === today;
          const Icon = done ? CheckCircle2 : Circle;
          return (
            <li
              key={day.id}
              className={cn("rounded-(--radius) border border-border p-4", isToday && "border-primary bg-accent/40")}
              aria-current={isToday ? "date" : undefined}
            >
              <div className="flex items-start gap-3">
                <Icon
                  className={cn("mt-0.5 size-5 shrink-0", done ? "text-primary" : "text-muted-foreground")}
                  aria-label={done ? "Done" : "Not done yet"}
                />
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">
                    Day {day.day_number}: {day.title}
                    {date ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {isToday ? "Today" : formatDateKey(date)}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-sm leading-relaxed">{day.guidance}</p>
                  {day.activities ? (
                    <Link
                      href={activityPath(day.activities.slug)}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      {day.activities.title} · {day.activities.duration_minutes} min
                    </Link>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">
        Programmes offer general wellbeing ideas, not medical advice. Go at your own pace and skip anything that doesn’t
        feel right.
      </p>
    </div>
  );
}
