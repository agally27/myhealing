"use client";

import { Trash2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { scaleLabel } from "@/features/checkins/scales";
import { formatDateKey } from "@/lib/dates";
import { deleteSleepAction } from "../actions";
import { formatDuration } from "../summary";

type Row = {
  id: string;
  sleep_date: string;
  bed_time: string;
  wake_time: string;
  duration_minutes: number | null;
  quality: number;
  notes: string | null;
};

export function SleepHistory({ rows }: { rows: Row[] }) {
  const [items, remove] = useOptimistic(rows, (current, id: string) => current.filter((r) => r.id !== id));
  const [, startTransition] = useTransition();
  return (
    <ul className="divide-y divide-border">
      {items.map((r) => (
        <li key={r.id} className="flex items-start gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {formatDateKey(r.sleep_date)} · {formatDuration(r.duration_minutes)}
            </p>
            <p className="text-sm text-muted-foreground">
              {r.bed_time}–{r.wake_time} · {scaleLabel("sleepQuality", r.quality)}
            </p>
            {r.notes ? <p className="mt-1 text-sm">{r.notes}</p> : null}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete sleep record for ${formatDateKey(r.sleep_date)}`}
            onClick={() =>
              startTransition(async () => {
                remove(r.id);
                const fd = new FormData();
                fd.set("id", r.id);
                const res = await deleteSleepAction(fd);
                if (!res.ok) toast.error(res.error);
              })
            }
          >
            <Trash2 />
          </Button>
        </li>
      ))}
    </ul>
  );
}
