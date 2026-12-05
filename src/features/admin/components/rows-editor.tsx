"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { allergenOptions } from "@/features/preferences/options";
import { saveChildrenAction } from "../actions";
import { aisleOptions, type ChildKind, ingredientUnits, type Option } from "../content-types";

type Row = Record<string, unknown> & { key: string };

const blank: Record<ChildKind, () => Record<string, unknown>> = {
  ingredients: () => ({ name: "", quantity: "", unit: "", note: "", aisle: "other", allergens: [] }),
  references: () => ({ citation: "", url: "" }),
  days: () => ({ title: "", prompt: "", activity_id: "" }),
};

const titles: Record<ChildKind, { heading: string; item: string; add: string }> = {
  ingredients: { heading: "Ingredients", item: "Ingredient", add: "Add ingredient" },
  references: { heading: "References", item: "Reference", add: "Add reference" },
  days: { heading: "Days", item: "Day", add: "Add day" },
};

const pick = (row: Record<string, unknown>, kind: ChildKind) =>
  Object.fromEntries(Object.keys(blank[kind]()).map((k) => [k, row[k] ?? (k === "allergens" ? [] : "")]));

const selectClass = "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm";

export function RowsEditor({
  typeKey,
  id,
  kind,
  initialRows,
  activities = [],
  expectedCount,
}: {
  typeKey: string;
  id: string;
  kind: ChildKind;
  initialRows: Record<string, unknown>[];
  activities?: Option[];
  expectedCount?: number;
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    initialRows.map((r) => ({ ...pick(r, kind), key: crypto.randomUUID() })),
  );
  const [state, action] = useActionState(saveChildrenAction.bind(null, typeKey, id), null);
  const t = titles[kind];

  const update = (key: string, field: string, value: unknown) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const move = (index: number, by: number) =>
    setRows((rs) => {
      const next = [...rs];
      const [row] = next.splice(index, 1);
      next.splice(index + by, 0, row);
      return next;
    });

  const payload = JSON.stringify(
    rows.map((row) => Object.fromEntries(Object.entries(row).filter(([k]) => k !== "key"))),
  );

  return (
    <form action={action} className="space-y-4" aria-label={t.heading}>
      <input type="hidden" name="rows" value={payload} />
      {expectedCount != null && rows.length !== expectedCount ? (
        <p className="rounded-xl bg-warm/30 px-4 py-2 text-sm" role="note">
          This challenge is {expectedCount} days long and has {rows.length} {rows.length === 1 ? "day" : "days"}. It can
          only be published with exactly one per day.
        </p>
      ) : null}
      <ol className="space-y-3">
        {rows.map((row, i) => {
          const label = `${t.item} ${i + 1}`;
          const fid = (f: string) => `${row.key}-${f}`;
          return (
            <li
              key={row.key}
              className="space-y-3 rounded-(--radius) border border-border bg-card p-4"
              aria-label={label}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{label}</span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${label} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${label} down`}
                    disabled={i === rows.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${label}`}
                    onClick={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {kind === "ingredients" ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={fid("name")}>Name</Label>
                      <Input
                        id={fid("name")}
                        value={String(row.name)}
                        maxLength={120}
                        required
                        onChange={(e) => update(row.key, "name", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={fid("quantity")}>Quantity</Label>
                      <Input
                        id={fid("quantity")}
                        type="number"
                        step="0.01"
                        min="0"
                        value={String(row.quantity)}
                        onChange={(e) => update(row.key, "quantity", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={fid("unit")}>Unit</Label>
                      <select
                        id={fid("unit")}
                        className={selectClass}
                        value={String(row.unit)}
                        onChange={(e) => update(row.key, "unit", e.target.value)}
                      >
                        <option value="">None</option>
                        {ingredientUnits.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor={fid("note")}>Note (optional)</Label>
                      <Input
                        id={fid("note")}
                        value={String(row.note)}
                        maxLength={120}
                        onChange={(e) => update(row.key, "note", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={fid("aisle")}>Aisle</Label>
                      <select
                        id={fid("aisle")}
                        className={selectClass}
                        value={String(row.aisle)}
                        onChange={(e) => update(row.key, "aisle", e.target.value)}
                      >
                        {aisleOptions.map((a) => (
                          <option key={a.value} value={a.value}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <fieldset className="space-y-1">
                    <legend className="text-sm font-semibold">Allergens in this ingredient</legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {allergenOptions.map((a) => {
                        const list = row.allergens as string[];
                        return (
                          <label key={a.value} className="flex items-center gap-1.5 text-sm">
                            <input
                              type="checkbox"
                              className="accent-primary"
                              checked={list.includes(a.value)}
                              onChange={(e) =>
                                update(
                                  row.key,
                                  "allergens",
                                  e.target.checked ? [...list, a.value] : list.filter((x) => x !== a.value),
                                )
                              }
                            />
                            {a.label}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </>
              ) : kind === "references" ? (
                <>
                  <div className="space-y-1">
                    <Label htmlFor={fid("citation")}>Citation</Label>
                    <Textarea
                      id={fid("citation")}
                      rows={2}
                      maxLength={500}
                      required
                      value={String(row.citation)}
                      onChange={(e) => update(row.key, "citation", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={fid("url")}>Link (optional, https only)</Label>
                    <Input
                      id={fid("url")}
                      type="url"
                      value={String(row.url)}
                      maxLength={1000}
                      onChange={(e) => update(row.key, "url", e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label htmlFor={fid("title")}>Title</Label>
                    <Input
                      id={fid("title")}
                      value={String(row.title)}
                      maxLength={120}
                      required
                      onChange={(e) => update(row.key, "title", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={fid("prompt")}>Prompt</Label>
                    <Textarea
                      id={fid("prompt")}
                      rows={3}
                      maxLength={1000}
                      required
                      value={String(row.prompt)}
                      onChange={(e) => update(row.key, "prompt", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={fid("activity")}>Linked activity (optional)</Label>
                    <select
                      id={fid("activity")}
                      className={selectClass}
                      value={String(row.activity_id)}
                      onChange={(e) => update(row.key, "activity_id", e.target.value)}
                    >
                      <option value="">None</option>
                      {activities.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        onClick={() => setRows((rs) => [...rs, { ...blank[kind](), key: crypto.randomUUID() }])}
      >
        <Plus aria-hidden="true" /> {t.add}
      </Button>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save {t.heading.toLowerCase()}</SubmitButton>
    </form>
  );
}
