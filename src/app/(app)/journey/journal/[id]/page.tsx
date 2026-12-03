import { ArrowLeft, Lock, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { scaleLabel } from "@/features/checkins/scales";
import { DeleteEntryButton, FavouriteToggle } from "@/features/journal/components/entry-controls";
import { PhotoManager } from "@/features/journal/components/photo-manager";
import { journalHref } from "@/features/journal/components/journal-toolbar";
import { entryTypeLabel } from "@/features/journal/entry-types";
import { getEntry, listMediaWithUrls } from "@/features/journal/server/service";
import { formatDateKey } from "@/lib/dates";
import { journalEntryPath, routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Journal entry" };

export default function EntryPage({ params, searchParams }: PageProps<"/journey/journal/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={routes.journal}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Journal
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <Entry params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Entry({ params, searchParams }: PageProps<"/journey/journal/[id]">) {
  const { id } = await params;
  const { saved } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [entry, photos] = await Promise.all([
    getEntry(supabase, user.id, id),
    listMediaWithUrls(supabase, user.id, id),
  ]);
  if (!entry) notFound();

  return (
    <article className="space-y-6">
      {saved ? (
        <p role="status" className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
          Entry saved. Thank you for taking this time for yourself.
        </p>
      ) : null}
      <header className="space-y-2">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-warm-foreground">
          <time dateTime={entry.entry_date}>{formatDateKey(entry.entry_date, { year: true })}</time>
          <span>{entryTypeLabel(entry.entry_type)}</span>
          {entry.is_private ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Lock className="size-3.5" aria-hidden="true" /> Private
            </span>
          ) : null}
        </p>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl leading-tight">{entry.title ?? "Untitled entry"}</h1>
          <FavouriteToggle entryId={entry.id} favourite={entry.is_favourite} />
        </div>
        {entry.mood ? (
          <p className="text-sm text-muted-foreground">Feeling {scaleLabel("mood", entry.mood)?.toLowerCase()}</p>
        ) : null}
      </header>
      <div className="rounded-(--radius) bg-card p-5 text-base leading-relaxed whitespace-pre-wrap shadow-soft sm:p-6">
        {entry.body}
      </div>
      {entry.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {entry.tags.map((t) => (
            <Badge key={t} variant="secondary" asChild>
              <Link href={journalHref({ tag: t })}>#{t}</Link>
            </Badge>
          ))}
        </div>
      ) : null}
      <PhotoManager entryId={entry.id} photos={photos} />
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button asChild variant="secondary" size="sm">
          <Link href={`${journalEntryPath(entry.id)}/edit`}>
            <Pencil aria-hidden="true" /> Edit
          </Link>
        </Button>
        <DeleteEntryButton entryId={entry.id} />
      </div>
    </article>
  );
}
