"use client";

import { Archive, Play, Trash2 } from "lucide-react";
import { useTransition } from "react";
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
import type { ActionResult } from "@/lib/action-result";
import { archiveProgrammeAction, deleteProgrammeAction, startProgrammeAction } from "../programme-actions";

function useProgrammeAction(action: (fd: FormData) => Promise<ActionResult>, programmeId: string) {
  const [pending, startTransition] = useTransition();
  const run = () =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("programmeId", programmeId);
      const res = await action(fd);
      if (res && !res.ok) toast.error(res.error);
      else if (res?.message) toast.success(res.message);
    });
  return [pending, run] as const;
}

export function StartProgrammeButton({ programmeId }: { programmeId: string }) {
  const [pending, run] = useProgrammeAction(startProgrammeAction, programmeId);
  return (
    <Button onClick={run} disabled={pending} aria-busy={pending || undefined}>
      <Play aria-hidden="true" /> {pending ? "Starting…" : "Start today"}
    </Button>
  );
}

export function ArchiveProgrammeButton({ programmeId }: { programmeId: string }) {
  const [pending, run] = useProgrammeAction(archiveProgrammeAction, programmeId);
  return (
    <Button variant="outline" onClick={run} disabled={pending}>
      <Archive aria-hidden="true" /> {pending ? "Archiving…" : "Stop and archive"}
    </Button>
  );
}

export function DeleteProgrammeButton({ programmeId }: { programmeId: string }) {
  const [pending, run] = useProgrammeAction(deleteProgrammeAction, programmeId);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="text-destructive">
          <Trash2 aria-hidden="true" /> Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this programme?</DialogTitle>
          <DialogDescription>
            The programme and any of its activities on your journey will be permanently deleted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button variant="destructive" onClick={run} disabled={pending}>
            {pending ? "Deleting…" : "Delete programme"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
