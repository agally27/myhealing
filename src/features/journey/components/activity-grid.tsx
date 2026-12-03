import { Clock } from "lucide-react";
import Link from "next/link";
import { activityPath } from "@/lib/routes";
import { categoryLabel, energyLabels, type Energy } from "../catalogue";
import { AddToTodayButton, SaveActivityButton } from "./activity-actions";

export type ActivitySummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  duration_minutes: number;
  energy_required: string;
};

export function ActivityGrid({ activities, savedIds }: { activities: ActivitySummary[]; savedIds: Set<string> }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {activities.map((a) => (
        <li key={a.id} className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold tracking-wide text-warm-foreground uppercase">
                {categoryLabel(a.category)}
              </p>
              <Link href={activityPath(a.slug)} className="font-heading text-lg leading-snug hover:underline">
                {a.title}
              </Link>
            </div>
            <SaveActivityButton activityId={a.id} title={a.title} saved={savedIds.has(a.id)} />
          </div>
          <p className="flex-1 text-sm text-muted-foreground">{a.summary}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" /> {a.duration_minutes} min
              </span>
              <span>{energyLabels[a.energy_required as Energy] ?? a.energy_required}</span>
            </p>
            <AddToTodayButton activityId={a.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}
