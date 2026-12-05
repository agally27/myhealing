"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useActionState, useEffect, useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  addShoppingItemAction,
  clearCheckedAction,
  deleteShoppingItemAction,
  deleteShoppingListAction,
  setShoppingItemCheckedAction,
} from "../actions";
import { type Aisle, aisleLabels, aisles } from "../options";
import { formatQuantity } from "../shopping";

export type ShoppingItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: string;
  checked: boolean;
};

export function ShoppingListView({ listId, items }: { listId: string; items: ShoppingItem[] }) {
  const [optimistic, setChecked] = useOptimistic(items, (current, change: { id: string; checked: boolean }) =>
    current.map((i) => (i.id === change.id ? { ...i, checked: change.checked } : i)),
  );
  const [pending, startTransition] = useTransition();
  const ticked = optimistic.filter((i) => i.checked).length;

  const toggle = (item: ShoppingItem) =>
    startTransition(async () => {
      setChecked({ id: item.id, checked: !item.checked });
      const fd = new FormData();
      fd.set("id", item.id);
      fd.set("checked", String(!item.checked));
      const res = await setShoppingItemCheckedAction(fd);
      if (!res.ok) toast.error(res.error);
    });

  const remove = (id: string) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", id);
      const res = await deleteShoppingItemAction(fd);
      if (!res.ok) toast.error(res.error);
    });

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {optimistic.length === 0
          ? "This list is empty. Add what you need below."
          : `${optimistic.length - ticked} of ${optimistic.length} still to get`}
      </p>
      {aisles.map((aisle) => {
        const inAisle = optimistic.filter((i) => i.aisle === aisle);
        if (inAisle.length === 0) return null;
        return (
          <section key={aisle} aria-labelledby={`aisle-${aisle}`} className="space-y-2">
            <h2 id={`aisle-${aisle}`} className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              {aisleLabels[aisle]}
            </h2>
            <ul className="divide-y divide-border rounded-(--radius) border border-border bg-card">
              {inAisle.map((item) => {
                const amount = formatQuantity(item.quantity, item.unit);
                return (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                    <input
                      type="checkbox"
                      id={`item-${item.id}`}
                      checked={item.checked}
                      onChange={() => toggle(item)}
                      className="size-5 shrink-0 accent-primary"
                    />
                    <label
                      htmlFor={`item-${item.id}`}
                      className={cn("flex-1 cursor-pointer", item.checked && "text-muted-foreground line-through")}
                    >
                      {item.name}
                      {amount ? <span className="text-muted-foreground"> · {amount}</span> : null}
                    </label>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${item.name}`}
                      disabled={pending}
                      onClick={() => remove(item.id)}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <AddItemForm listId={listId} />
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          variant="secondary"
          disabled={ticked === 0 || pending}
          onClick={() =>
            startTransition(async () => {
              const fd = new FormData();
              fd.set("listId", listId);
              const res = await clearCheckedAction(fd);
              if (res.ok) toast.success(res.message);
              else toast.error(res.error);
            })
          }
        >
          Remove ticked items
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const fd = new FormData();
              fd.set("id", listId);
              const res = await deleteShoppingListAction(fd);
              if (res && !res.ok) toast.error(res.error);
            })
          }
        >
          <Trash2 aria-hidden="true" /> Delete list
        </Button>
      </div>
    </div>
  );
}

function AddItemForm({ listId }: { listId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(addShoppingItemAction, null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
      <input type="hidden" name="listId" value={listId} />
      <div className="space-y-2">
        <Label htmlFor="new-item">Add an item</Label>
        <Input id="new-item" name="name" maxLength={120} required placeholder="For example: oat milk" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-item-aisle">Aisle</Label>
        <Select name="aisle" defaultValue={"other" satisfies Aisle}>
          <SelectTrigger id="new-item-aisle" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {aisles.map((a) => (
              <SelectItem key={a} value={a}>
                {aisleLabels[a]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending}>
        <Plus aria-hidden="true" /> Add
      </Button>
      {state && !state.ok ? <p className="text-sm text-destructive sm:col-span-3">{state.error}</p> : null}
    </form>
  );
}
