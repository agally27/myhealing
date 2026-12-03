import { Leaf } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ActivityGrid } from "@/features/journey/components/activity-grid";
import { activityCategories } from "@/features/journey/catalogue";
import { listPublishedActivities, listSavedActivityIds } from "@/features/journey/server/service";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Activities" };

export default function ActivitiesPage({ searchParams }: PageProps<"/journey/activities">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Activities searchParams={searchParams} />
    </Suspense>
  );
}

async function Activities({ searchParams }: Pick<PageProps<"/journey/activities">, "searchParams">) {
  const { category } = await searchParams;
  const selected = activityCategories.some((c) => c.value === category) ? (category as string) : null;
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [activities, savedIds] = await Promise.all([
    listPublishedActivities(supabase),
    listSavedActivityIds(supabase, user.id),
  ]);
  const present = activityCategories.filter((c) => activities.some((a) => a.category === c.value));
  const shown = selected ? activities.filter((a) => a.category === selected) : activities;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activities"
        description="Short practices for body and mind. Add any of them to today's plan or save them for later."
      />
      {activities.length === 0 ? (
        <EmptyState
          icon={Leaf}
          title="The library is being prepared"
          description="Our team is reviewing activities before they're published. Please check back soon."
        />
      ) : (
        <>
          <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
            {[{ value: null, label: "All" }, ...present].map((c) => {
              const active = c.value === selected;
              return (
                <Link
                  key={c.label}
                  href={c.value ? `${routes.activities}?category=${c.value}` : routes.activities}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-full border border-border px-3.5 text-sm font-semibold text-muted-foreground hover:text-foreground",
                    active && "border-primary bg-accent text-accent-foreground",
                  )}
                >
                  {c.label}
                </Link>
              );
            })}
          </nav>
          <ActivityGrid activities={shown} savedIds={savedIds} />
        </>
      )}
    </div>
  );
}
