import { PersonStanding } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { WeekSummary } from "@/features/studios/components/week-summary";
import { listYogaActivities } from "@/features/studios/server/service";
import { yogaPracticePath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Yoga" };

export default function YogaPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Yoga"
        description="Gentle practices, one step at a time. Move slowly, stay within what feels comfortable, and skip anything that doesn't suit you today."
      />
      <Suspense fallback={<p className="h-5" />}>
        <WeekSummary studio="yoga" />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Practices />
      </Suspense>
      <p className="text-xs text-muted-foreground">
        If you’re pregnant, recovering from injury or have a health condition, check with your GP or a qualified yoga
        teacher first.
      </p>
    </div>
  );
}

async function Practices() {
  await requireMember();
  const supabase = await createSupabaseServerClient();
  const practices = await listYogaActivities(supabase);
  if (!practices.length) {
    return (
      <EmptyState
        icon={PersonStanding}
        title="Yoga practices are on their way"
        description="Our team is preparing practices. They'll appear here once they're ready."
      />
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {practices.map((p) => (
        <li key={p.id}>
          <Link
            href={yogaPracticePath(p.slug)}
            className="block h-full rounded-(--radius) border border-border p-4 transition-colors hover:bg-muted"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{p.title}</span>
              <span className="text-sm text-muted-foreground">{p.duration_minutes} min</span>
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">{p.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
