import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EntryForm } from "@/features/journal/components/entry-form";
import { addDays, localDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";

export const metadata: Metadata = { title: "New journal entry" };

export default function NewEntryPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={routes.journal}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Journal
      </Link>
      <PageHeader title="New entry" description="Take your time. You can add photos after saving." />
      <Suspense fallback={<PageSkeleton />}>
        <NewEntry />
      </Suspense>
    </div>
  );
}

async function NewEntry() {
  const { profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  return <EntryForm today={today} minDate={addDays(today, -366)} />;
}
