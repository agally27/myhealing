"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setSavedAction } from "../actions";
import type { SavableType } from "../schemas";

export function SaveButton({
  contentType,
  contentId,
  title,
  saved,
  withLabel = false,
}: {
  contentType: SavableType;
  contentId: string;
  title: string;
  saved: boolean;
  withLabel?: boolean;
}) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved);
  const [, startTransition] = useTransition();
  const label = optimisticSaved ? `Remove "${title}" from saved` : `Save "${title}"`;
  return (
    <Button
      variant={withLabel ? "secondary" : "ghost"}
      size={withLabel ? "default" : "icon-sm"}
      aria-pressed={optimisticSaved}
      aria-label={label}
      onClick={() =>
        startTransition(async () => {
          const next = !optimisticSaved;
          setOptimisticSaved(next);
          const fd = new FormData();
          fd.set("contentType", contentType);
          fd.set("contentId", contentId);
          fd.set("saved", String(next));
          const res = await setSavedAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      {optimisticSaved ? (
        <BookmarkCheck className="text-primary" aria-hidden="true" />
      ) : (
        <Bookmark aria-hidden="true" />
      )}
      {withLabel ? (optimisticSaved ? "Saved" : "Save") : null}
    </Button>
  );
}
