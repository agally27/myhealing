"use client";

import { NotebookPen, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { deleteInsightAction, generateInsightAction } from "../actions";

function report(res: ActionResult) {
  if (!res.ok) toast.error(res.error);
  else if (res.message) toast.success(res.message);
}

export function GenerateInsightButton({ label = "Reflect on my last two weeks" }: { label?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => startTransition(async () => report(await generateInsightAction()))}
    >
      <NotebookPen aria-hidden="true" />
      {pending ? "Reflecting…" : label}
    </Button>
  );
}

export function DeleteInsightButton({ insightId }: { insightId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("insightId", insightId);
          report(await deleteInsightAction(fd));
        })
      }
    >
      <Trash2 aria-hidden="true" /> {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
