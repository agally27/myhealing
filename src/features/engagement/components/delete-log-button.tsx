"use client";

import { Trash2 } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { deleteLogAction } from "../actions";

export function DeleteLogButton({ id, kind, label }: { id: string; kind: "nature" | "detox"; label: string }) {
  return (
    <ActionButton
      variant="ghost"
      size="icon-sm"
      action={deleteLogAction}
      fields={{ id, kind }}
      aria-label={`Delete ${label}`}
    >
      <Trash2 aria-hidden="true" />
    </ActionButton>
  );
}
