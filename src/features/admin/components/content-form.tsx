"use client";

import { useActionState, useId } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveContentAction } from "../actions";
import { contentType, type Field } from "../content-types";
import { AudioUpload } from "./audio-upload";

type Values = Record<string, unknown>;

const control = "rounded-xl bg-card";
const chip =
  "cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

function FieldInput({ field, value, errors }: { field: Field; value: unknown; errors?: string[] }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const invalid = Boolean(errors?.length);
  const describedBy = [invalid ? errorId : null, field.help ? hintId : null].filter(Boolean).join(" ") || undefined;
  const text = value == null ? "" : String(value);
  const label = `${field.label}${field.required ? "" : " (optional)"}`;

  let input: React.ReactNode;
  switch (field.kind) {
    case "textarea":
      input = (
        <Textarea
          id={id}
          name={field.name}
          defaultValue={text}
          rows={field.rows ?? 3}
          maxLength={field.max}
          required={field.required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={control}
        />
      );
      break;
    case "select":
      input = (
        <select
          id={id}
          name={field.name}
          defaultValue={text}
          required={field.required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="h-11 w-full rounded-xl border border-input bg-card px-3 text-base"
        >
          <option value="">{field.required ? "Choose…" : "None"}</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "multiselect": {
      const selected = new Set(Array.isArray(value) ? (value as string[]) : []);
      return (
        <fieldset className="space-y-2" aria-describedby={describedBy}>
          <legend className="text-sm font-semibold">{label}</legend>
          <div className="flex flex-wrap gap-2">
            {field.options?.map((o) => (
              <label key={o.value} className={chip}>
                <input
                  type="checkbox"
                  name={field.name}
                  value={o.value}
                  defaultChecked={selected.has(o.value)}
                  className="sr-only"
                />
                {o.label}
              </label>
            ))}
          </div>
          {field.help ? (
            <p id={hintId} className="text-xs text-muted-foreground">
              {field.help}
            </p>
          ) : null}
          {invalid ? (
            <p id={errorId} className="text-sm text-destructive">
              {errors![0]}
            </p>
          ) : null}
        </fieldset>
      );
    }
    case "boolean":
      return (
        <div className="flex items-start gap-3">
          <input
            id={id}
            type="checkbox"
            name={field.name}
            defaultChecked={value === true}
            className="mt-1 size-4 accent-primary"
            aria-describedby={describedBy}
          />
          <div className="space-y-1">
            <Label htmlFor={id}>{field.label}</Label>
            {field.help ? (
              <p id={hintId} className="text-xs text-muted-foreground">
                {field.help}
              </p>
            ) : null}
          </div>
        </div>
      );
    default:
      input = (
        <Input
          id={id}
          name={field.name}
          type={
            field.kind === "number" ? "number" : field.kind === "date" ? "date" : field.kind === "url" ? "url" : "text"
          }
          defaultValue={text}
          required={field.required}
          maxLength={field.kind === "number" ? undefined : field.max}
          min={field.kind === "number" ? field.min : undefined}
          max={field.kind === "number" ? field.max : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`h-11 px-4 text-base ${control}`}
          {...(field.kind === "slug"
            ? { pattern: "[a-z0-9]+(-[a-z0-9]+)*", autoCapitalize: "off", spellCheck: false }
            : {})}
        />
      );
  }
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {field.help && !invalid ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {field.help}
        </p>
      ) : null}
      {invalid ? (
        <p id={errorId} className="text-sm text-destructive">
          {errors![0]}
        </p>
      ) : null}
    </div>
  );
}

export function ContentForm({ typeKey, id, values }: { typeKey: string; id: string | null; values: Values }) {
  const type = contentType(typeKey)!;
  const [state, action] = useActionState(saveContentAction.bind(null, typeKey, id), null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-5" aria-label={`${id ? "Edit" : "New"} ${type.singular}`}>
      {type.audioUpload ? (
        <AudioUpload
          initial={{
            storage_path: (values.storage_path as string | undefined) ?? "",
            mime_type: (values.mime_type as string | undefined) ?? "",
            duration_seconds: (values.duration_seconds as number | undefined) ?? null,
          }}
          errors={errors?.storage_path}
        />
      ) : null}
      {type.fields.map((f) => (
        <FieldInput
          key={f.name}
          field={f}
          value={id ? values[f.name] : (values[f.name] ?? f.default)}
          errors={errors?.[f.name]}
        />
      ))}
      <div className="space-y-2">
        <Label htmlFor="review-note">Editor’s note (optional, never shown to members)</Label>
        <Textarea
          id="review-note"
          name="review_note"
          defaultValue={(values.review_note as string | undefined) ?? ""}
          rows={2}
          maxLength={1000}
          className={control}
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">{id ? "Save changes" : `Create ${type.singular}`}</SubmitButton>
    </form>
  );
}
