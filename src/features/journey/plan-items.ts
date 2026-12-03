import type { PlanItem } from "./components/journey-plan";

type Row = {
  id: string;
  status: string;
  reason: string | null;
  rescheduled_from: string | null;
  activity: { slug: string; title: string; category: string; duration_minutes: number } | null;
};

/** Narrow service rows to the client component's props (drops hidden activities). */
export function toPlanItems(rows: Row[]): PlanItem[] {
  return rows.flatMap((r) =>
    r.activity
      ? [
          {
            id: r.id,
            status: r.status,
            reason: r.reason,
            rescheduled_from: r.rescheduled_from,
            activity: {
              slug: r.activity.slug,
              title: r.activity.title,
              category: r.activity.category,
              duration_minutes: r.activity.duration_minutes,
            },
          },
        ]
      : [],
  );
}
