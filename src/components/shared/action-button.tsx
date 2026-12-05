"use client";

import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick"> & {
  action: (formData: FormData) => Promise<ActionResult<unknown>>;
  fields: Record<string, string>;
  /** Asked with window.confirm before running (for destructive actions). */
  confirm?: string;
  onDone?: () => void;
};

/** A button that runs a Server Action with fixed fields and reports the result as a toast. */
export function ActionButton({ action, fields, confirm, onDone, children, disabled, ...props }: Props) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        startTransition(async () => {
          const fd = new FormData();
          for (const [k, v] of Object.entries(fields)) fd.set(k, v);
          const res = await action(fd);
          if (res.ok) {
            if (res.message) toast.success(res.message);
            onDone?.();
          } else toast.error(res.error);
        });
      }}
      {...props}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}
