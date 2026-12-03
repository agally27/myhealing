import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EntryForm } from "@/features/journal/components/entry-form";
import { getEntry } from "@/features/journal/server/service";
import { addDays, localDateKey } from "@/lib/dates";
import { journalEntryPath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Edit journal entry" };

export default function EditEntryPage({ params }: PageProps<"/journey/journal/[id]/edit">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Suspense fallback={<PageSkeleton />}>
        <EditEntry params={params} />
      </Suspense>
    </div>
  );
}

async function EditEntry({ params }: Pick<PageProps<"/journey/journal/[id]/edit">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, profile } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const entry = await getEntry(supabase, user.id, id);
  if (!entry) notFound();
  const today = localDateKey(new Date(), profile.timezone);
  return (
    <>
      <Link
        href={journalEntryPath(id)}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to entry
      </Link>
      <PageHeader title="Edit entry" />
      <EntryForm entry={entry} today={today} minDate={addDays(today, -366)} />
    </>
  );
}
