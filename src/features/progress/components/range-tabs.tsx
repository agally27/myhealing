import Link from "next/link";
import { cn } from "@/lib/utils";
import type { RangeKey } from "../summaries";

const labels: Record<RangeKey, string> = { week: "7 days", month: "30 days", quarter: "90 days" };

export function RangeTabs({ base, current, ranges }: { base: string; current: RangeKey; ranges: RangeKey[] }) {
  return (
    <nav aria-label="Time range" className="flex gap-1 rounded-full border border-border p-1">
      {ranges.map((r) => (
        <Link
          key={r}
          href={`${base}?range=${r}`}
          aria-current={r === current ? "page" : undefined}
          className={cn(
            "rounded-full px-3 py-1 text-sm font-semibold text-muted-foreground hover:text-foreground",
            r === current && "bg-primary text-primary-foreground hover:text-primary-foreground",
          )}
        >
          {labels[r]}
        </Link>
      ))}
    </nav>
  );
}
