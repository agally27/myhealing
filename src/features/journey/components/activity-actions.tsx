"use client";

import { Bookmark, BookmarkCheck, CalendarPlus } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToTodayAction, setActivitySavedAction } from "../actions";

export function SaveActivityButton({
  activityId,
  title,
  saved,
}: {
  activityId: string;
  title: string;
  saved: boolean;
}) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved);
  const [, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={optimisticSaved}
      aria-label={optimisticSaved ? `Remove "${title}" from saved` : `Save "${title}"`}
      onClick={() =>
        startTransition(async () => {
          const next = !optimisticSaved;
          setOptimisticSaved(next);
          const fd = new FormData();
          fd.set("activityId", activityId);
          fd.set("saved", String(next));
          const res = await setActivitySavedAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      {optimisticSaved ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
    </Button>
  );
}

export function AddToTodayButton({ activityId, size = "sm" }: { activityId: string; size?: "sm" | "default" }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      size={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("activityId", activityId);
          const res = await addToTodayAction(fd);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
        })
      }
    >
      <CalendarPlus aria-hidden="true" /> {pending ? "Adding…" : "Add to today"}
    </Button>
  );
}
