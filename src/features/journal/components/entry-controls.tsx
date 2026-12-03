"use client";

import { Star, Trash2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteEntryAction, toggleFavouriteAction } from "../actions";

export function FavouriteToggle({ entryId, favourite }: { entryId: string; favourite: boolean }) {
  const [value, setValue] = useOptimistic(favourite);
  const [, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={value}
      aria-label={value ? "Remove from favourites" : "Add to favourites"}
      onClick={() =>
        startTransition(async () => {
          setValue(!value);
          const fd = new FormData();
          fd.set("entryId", entryId);
          fd.set("value", String(!value));
          const res = await toggleFavouriteAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      <Star className={value ? "fill-warm text-warm" : undefined} />
    </Button>
  );
}

export function DeleteEntryButton({ entryId }: { entryId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive">
          <Trash2 aria-hidden="true" /> Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this entry?</DialogTitle>
          <DialogDescription>
            The entry and its photos will be permanently deleted. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const fd = new FormData();
                fd.set("entryId", entryId);
                const res = await deleteEntryAction(fd);
                if (res && !res.ok) toast.error(res.error);
              })
            }
          >
            {pending ? "Deleting…" : "Delete entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
