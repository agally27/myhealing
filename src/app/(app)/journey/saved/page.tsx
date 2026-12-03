import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { ActivityGrid } from "@/features/journey/components/activity-grid";
import { listSavedActivities } from "@/features/journey/server/service";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Saved />
    </Suspense>
  );
}

async function Saved() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const saved = await listSavedActivities(supabase, user.id);
  return (
    <div className="space-y-6">
      <PageHeader title="Saved" description="Activities you've kept for later." />
      {saved.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          description="Tap the bookmark on any activity to keep it here."
          action={
            <Button asChild variant="secondary">
              <Link href={routes.activities}>Browse activities</Link>
            </Button>
          }
        />
      ) : (
        <ActivityGrid activities={saved} savedIds={new Set(saved.map((a) => a.id))} />
      )}
    </div>
  );
}
