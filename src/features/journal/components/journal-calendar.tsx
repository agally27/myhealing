import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { addMonths, formatDateKey, formatMonthKey, monthGrid } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { journalHref } from "./journal-toolbar";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function JournalCalendar({
  month,
  today,
  counts,
}: {
  month: string;
  today: string;
  counts: Map<string, number>;
}) {
  const weeks = monthGrid(month);
  const isCurrent = month >= today.slice(0, 7);
  return (
    <section
      aria-labelledby="calendar-title"
      className="space-y-4 rounded-(--radius) border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <Link
          href={journalHref({ view: "calendar", month: addMonths(month, -1) })}
          className="rounded-full p-2 hover:bg-muted"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h2 id="calendar-title" className="text-xl">
          {formatMonthKey(month)}
        </h2>
        {isCurrent ? (
          <span className="size-9" />
        ) : (
          <Link
            href={journalHref({ view: "calendar", month: addMonths(month, 1) })}
            className="rounded-full p-2 hover:bg-muted"
            aria-label="Next month"
          >
            <ChevronRight className="size-5" />
          </Link>
        )}
      </div>
      <table className="w-full table-fixed border-separate border-spacing-1 text-center">
        <thead>
          <tr>
            {weekdays.map((d) => (
              <th key={d} scope="col" className="pb-1 text-xs font-semibold text-muted-foreground">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((day, i) => {
                if (!day) return <td key={i} />;
                const count = counts.get(day) ?? 0;
                const label = `${formatDateKey(day)}: ${count === 0 ? "no entries" : `${count} ${count === 1 ? "entry" : "entries"}`}`;
                const content = (
                  <>
                    <span className={cn("text-sm", day === today && "font-bold text-primary")}>
                      {Number(day.slice(8))}
                    </span>
                    {count > 0 ? (
                      <span className="mx-auto mt-1 block size-1.5 rounded-full bg-primary" aria-hidden="true" />
                    ) : (
                      <span className="mt-1 block size-1.5" aria-hidden="true" />
                    )}
                  </>
                );
                return (
                  <td key={day}>
                    {count > 0 ? (
                      <Link
                        href={journalHref({ date: day })}
                        aria-label={label}
                        className="block rounded-xl bg-accent/60 py-2 hover:bg-accent"
                      >
                        {content}
                      </Link>
                    ) : (
                      <span aria-label={label} className="block py-2 text-muted-foreground">
                        {content}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
