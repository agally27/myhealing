import { CalendarDays, List, Search, Star } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { JournalFilters } from "../schemas";

export function journalHref(filters: Partial<Record<keyof JournalFilters, string | undefined>>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);
  const qs = params.toString();
  return qs ? `${routes.journal}?${qs}` : routes.journal;
}

const pill =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold text-muted-foreground hover:text-foreground";
const pillActive = "border-primary bg-accent text-accent-foreground";

/** Plain GET form + links: works without JavaScript and keeps filters in the URL. */
export function JournalToolbar({ filters, tags }: { filters: JournalFilters; tags: string[] }) {
  const calendar = filters.view === "calendar";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <form role="search" action={routes.journal} className="flex min-w-0 flex-1 gap-2">
          <label htmlFor="journal-search" className="sr-only">
            Search your journal
          </label>
          <Input
            id="journal-search"
            name="q"
            type="search"
            defaultValue={filters.q ?? ""}
            placeholder="Search your journal"
            className="h-10 min-w-0 rounded-full bg-card px-4"
          />
          {filters.tag ? <input type="hidden" name="tag" value={filters.tag} /> : null}
          {filters.favourites ? <input type="hidden" name="favourites" value="1" /> : null}
          <Button type="submit" variant="secondary" size="icon" aria-label="Search">
            <Search />
          </Button>
        </form>
        <div className="flex gap-1 rounded-full border border-border p-1" role="group" aria-label="View">
          <Link
            href={journalHref({ ...filters, view: undefined, month: undefined })}
            aria-current={!calendar ? "page" : undefined}
            className={cn("rounded-full p-1.5 text-muted-foreground", !calendar && "bg-accent text-accent-foreground")}
          >
            <List className="size-4" aria-hidden="true" />
            <span className="sr-only">List view</span>
          </Link>
          <Link
            href={journalHref({ view: "calendar", month: filters.month })}
            aria-current={calendar ? "page" : undefined}
            className={cn("rounded-full p-1.5 text-muted-foreground", calendar && "bg-accent text-accent-foreground")}
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            <span className="sr-only">Calendar view</span>
          </Link>
        </div>
      </div>
      {!calendar ? (
        <nav aria-label="Filter entries" className="flex flex-wrap gap-2">
          <Link
            href={journalHref({ q: filters.q })}
            className={cn(pill, !filters.tag && !filters.favourites && !filters.date && pillActive)}
          >
            All
          </Link>
          <Link
            href={journalHref({ q: filters.q, favourites: filters.favourites ? undefined : "1" })}
            aria-pressed={Boolean(filters.favourites)}
            className={cn(pill, filters.favourites && pillActive)}
          >
            <Star className="size-3.5" aria-hidden="true" /> Favourites
          </Link>
          {tags.map((tag) => (
            <Link
              key={tag}
              href={journalHref({ q: filters.q, tag: filters.tag === tag ? undefined : tag })}
              aria-pressed={filters.tag === tag}
              className={cn(pill, filters.tag === tag && pillActive)}
            >
              #{tag}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
