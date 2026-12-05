"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setAffirmationSavedAction } from "../actions";

export function AffirmationSaveButton({ affirmationId, saved }: { affirmationId: string; saved: boolean }) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved);
  const [, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={optimisticSaved}
      onClick={() =>
        startTransition(async () => {
          const next = !optimisticSaved;
          setOptimisticSaved(next);
          const fd = new FormData();
          fd.set("affirmationId", affirmationId);
          fd.set("saved", String(next));
          const res = await setAffirmationSavedAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      <Heart className={optimisticSaved ? "fill-current text-primary" : undefined} aria-hidden="true" />
      {optimisticSaved ? "In my affirmations" : "Keep"}
    </Button>
  );
}
