"use client";

import { ActionButton } from "@/components/shared/action-button";
import { setNewsItemStatusAction } from "../actions";

export function NewsItemControls({ id, status, title }: { id: string; status: string; title: string }) {
  return (
    <div className="flex gap-2">
      {status !== "published" ? (
        <ActionButton
          size="sm"
          action={setNewsItemStatusAction}
          fields={{ id, status: "published" }}
          aria-label={`Publish: ${title}`}
        >
          Publish
        </ActionButton>
      ) : null}
      {status !== "archived" ? (
        <ActionButton
          size="sm"
          variant="outline"
          action={setNewsItemStatusAction}
          fields={{ id, status: "archived" }}
          aria-label={`Hide: ${title}`}
        >
          Hide
        </ActionButton>
      ) : null}
    </div>
  );
}
