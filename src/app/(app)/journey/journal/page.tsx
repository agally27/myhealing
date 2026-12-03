import { BookHeart, PenLine, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { EntryList } from "@/features/journal/components/entry-list";
import { JournalCalendar } from "@/features/journal/components/journal-calendar";
import { JournalToolbar, journalHref } from "@/features/journal/components/journal-toolbar";
import { journalFilterSchema } from "@/features/journal/schemas";
import { entryCountsByDate, listEntries, listTags } from "@/features/journal/server/service";
import { formatDateKey, localDateKey, monthRange } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Journal" };

export default function JournalPage({ searchParams }: PageProps<"/journey/journal">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal"
        description="A private place to write, reflect and notice. Only you can read it."
        actions={
          <Button asChild>
            <Link href={routes.journalNew}>
              <PenLine aria-hidden="true" /> New entry
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Journal searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Journal({ searchParams }: Pick<PageProps<"/journey/journal">, "searchParams">) {
  const raw = await searchParams;
  const filters = journalFilterSchema.parse(
    Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
  );
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const supabase = await createSupabaseServerClient();
  const tags = await listTags(supabase, user.id);

  if (filters.view === "calendar") {
    const month = filters.month && filters.month <= today.slice(0, 7) ? filters.month : today.slice(0, 7);
    const { from, to } = monthRange(month);
    const counts = await entryCountsByDate(supabase, user.id, from, to);
    return (
      <>
        <JournalToolbar filters={{ ...filters, month }} tags={tags} />
        <JournalCalendar month={month} today={today} counts={counts} />
      </>
    );
  }

  const entries = await listEntries(supabase, user.id, filters);
  const filtered = Boolean(filters.q || filters.tag || filters.favourites || filters.date);
  return (
    <>
      <JournalToolbar filters={filters} tags={tags} />
      {raw.deleted ? (
        <p role="status" className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
          Entry deleted.
        </p>
      ) : null}
      {filters.date ? (
        <p className="text-sm text-muted-foreground">
          Showing entries from {formatDateKey(filters.date, { year: true })}.{" "}
          <Link href={journalHref({})} className="font-semibold text-primary hover:underline">
            Show all
          </Link>
        </p>
      ) : null}
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : filtered ? (
        <EmptyState
          icon={SearchX}
          title="No matching entries"
          description="Try a different word or clear your filters."
          action={
            <Button asChild variant="secondary">
              <Link href={routes.journal}>Clear filters</Link>
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={BookHeart}
          title="Your journal is waiting"
          description="Write a line or a page. Gratitude, feelings or just today. It all counts."
          action={
            <Button asChild>
              <Link href={routes.journalNew}>Write your first entry</Link>
            </Button>
          }
        />
      )}
    </>
  );
}
