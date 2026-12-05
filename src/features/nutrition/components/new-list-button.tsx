"use client";

import { Plus } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createEmptyShoppingListAction } from "../actions";

export function NewShoppingListButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await createEmptyShoppingListAction();
          if (res && !res.ok) toast.error(res.error);
        })
      }
    >
      <Plus aria-hidden="true" /> New list
    </Button>
  );
}
