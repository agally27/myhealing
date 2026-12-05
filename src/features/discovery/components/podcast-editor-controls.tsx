"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deletePodcastAction, setPodcastStatusAction } from "../actions";

export function PodcastEditorControls({ id, title, status }: { id: string; title: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const run = (fn: (fd: FormData) => Promise<{ ok: boolean; message?: string; error?: string }>, extra = {}) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", id);
      for (const [k, v] of Object.entries(extra)) fd.set(k, String(v));
      const res = await fn(fd);
      if (res.ok) toast.success(res.message ?? "Done.");
      else toast.error(res.error ?? "Something went wrong.");
    });
  return (
    <div className="flex flex-wrap gap-2">
      {status === "published" ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() => run(setPodcastStatusAction, { status: "draft" })}
        >
          Unpublish
        </Button>
      ) : (
        <Button
          size="sm"
          disabled={pending}
          aria-label={`Publish ${title}`}
          onClick={() => run(setPodcastStatusAction, { status: "published" })}
        >
          Publish
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        aria-label={`Remove ${title}`}
        onClick={() => run(deletePodcastAction)}
      >
        Remove
      </Button>
    </div>
  );
}
