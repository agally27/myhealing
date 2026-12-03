import { Camera, Lock, Star } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { scaleLabel } from "@/features/checkins/scales";
import { formatDateKey } from "@/lib/dates";
import { journalEntryPath } from "@/lib/routes";
import { entryTypeLabel } from "../entry-types";
import type { JournalListEntry } from "../server/service";

function excerpt(body: string, length = 180) {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length).trimEnd()}…` : flat;
}

export function EntryList({ entries }: { entries: JournalListEntry[] }) {
  return (
    <ul className="space-y-3">
      {entries.map((e) => (
        <li key={e.id}>
          <Link
            href={journalEntryPath(e.id)}
            className="block space-y-2 rounded-(--radius) border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground">
              <time dateTime={e.entry_date}>{formatDateKey(e.entry_date, { year: true })}</time>
              <span>{entryTypeLabel(e.entry_type)}</span>
              {e.mood ? <span>Feeling {scaleLabel("mood", e.mood)?.toLowerCase()}</span> : null}
              <span className="ml-auto flex items-center gap-2">
                {e.is_private ? (
                  <span className="inline-flex items-center gap-1" title="Private">
                    <Lock className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">Private</span>
                  </span>
                ) : null}
                {e.photoCount > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Camera className="size-3.5" aria-hidden="true" /> {e.photoCount}
                    <span className="sr-only">photos</span>
                  </span>
                ) : null}
                {e.is_favourite ? (
                  <span className="inline-flex items-center">
                    <Star className="size-3.5 fill-warm text-warm" aria-hidden="true" />
                    <span className="sr-only">Favourite</span>
                  </span>
                ) : null}
              </span>
            </div>
            {e.title ? <p className="font-heading text-lg leading-snug">{e.title}</p> : null}
            <p className="text-sm text-muted-foreground">{excerpt(e.body)}</p>
            {e.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {e.tags.map((t) => (
                  <Badge key={t} variant="secondary">
                    #{t}
                  </Badge>
                ))}
              </div>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
