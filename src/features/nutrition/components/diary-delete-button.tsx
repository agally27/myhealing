"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteDiaryEntryAction } from "../actions";

export function DiaryDeleteButton({ id, label }: { id: string; label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={`Delete ${label}`}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("id", id);
          const res = await deleteDiaryEntryAction(fd);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
        })
      }
    >
      <Trash2 aria-hidden="true" />
    </Button>
  );
}
