"use client";

import { ActionButton } from "@/components/shared/action-button";
import { deleteContentAction, setStatusAction } from "../actions";
import type { ContentStatus } from "../content-types";

export function StatusControls({
  typeKey,
  id,
  status,
  publishedBefore,
  label,
}: {
  typeKey: string;
  id: string;
  status: ContentStatus;
  publishedBefore: boolean;
  label: string;
}) {
  const setStatus = setStatusAction.bind(null, typeKey);
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "published" ? (
        <ActionButton action={setStatus} fields={{ id, status: "published" }}>
          Publish
        </ActionButton>
      ) : (
        <ActionButton variant="outline" action={setStatus} fields={{ id, status: "draft" }}>
          Unpublish (back to draft)
        </ActionButton>
      )}
      {status !== "archived" ? (
        <ActionButton
          variant="outline"
          action={setStatus}
          fields={{ id, status: "archived" }}
          confirm={status === "published" ? `Archive “${label}”? Members will no longer see it.` : undefined}
        >
          Archive
        </ActionButton>
      ) : null}
      {!publishedBefore ? (
        <ActionButton
          variant="destructive"
          action={deleteContentAction.bind(null, typeKey)}
          fields={{ id }}
          confirm={`Delete “${label}” permanently?`}
        >
          Delete
        </ActionButton>
      ) : null}
    </div>
  );
}

export function DeleteDraftButton({ typeKey, id, label }: { typeKey: string; id: string; label: string }) {
  return (
    <ActionButton
      variant="destructive"
      action={deleteContentAction.bind(null, typeKey)}
      fields={{ id }}
      confirm={`Delete “${label}” permanently?`}
    >
      Delete
    </ActionButton>
  );
}
