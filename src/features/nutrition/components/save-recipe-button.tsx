"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setRecipeSavedAction } from "../actions";

export function SaveRecipeButton({ recipeId, title, saved }: { recipeId: string; title: string; saved: boolean }) {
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
          fd.set("recipeId", recipeId);
          fd.set("saved", String(next));
          const res = await setRecipeSavedAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      {optimisticSaved ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
    </Button>
  );
}
