import { z } from "zod";
import { aisleOptions, type ContentType, type Field, ingredientUnits } from "./content-types";
import { allergenOptions } from "@/features/preferences/options";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

function fieldSchema(field: Field): z.ZodType {
  const values = (field.options ?? []).map((o) => o.value) as [string, ...string[]];
  switch (field.kind) {
    case "text":
    case "textarea":
    case "slug":
    case "url": {
      let s = z.string().trim();
      if (field.required) s = s.min(1, "Required");
      if (field.max) s = s.max(field.max, `Keep it under ${field.max} characters`);
      if (field.kind === "slug") s = s.regex(SLUG, "Lowercase letters, numbers and single hyphens only");
      if (field.kind === "url") s = s.regex(/^https:\/\//, "Must start with https://");
      return field.required ? s : z.preprocess(blankToNull, s.nullable());
    }
    case "number": {
      let n = z.coerce.number("Enter a number").int("Whole numbers only");
      if (field.min != null) n = n.min(field.min, `At least ${field.min}`);
      if (field.max != null) n = n.max(field.max, `At most ${field.max}`);
      return field.required ? n : z.preprocess(blankToNull, n.nullable());
    }
    case "select": {
      const e = z.enum(values, "Choose an option");
      return field.required ? e : z.preprocess(blankToNull, e.nullable());
    }
    case "multiselect": {
      const a = z.array(z.enum(values));
      return field.required ? a.min(1, "Choose at least one") : a;
    }
    case "boolean":
      return z.boolean();
    case "date": {
      const d = z.string().regex(DATE, "Choose a date");
      return field.required ? d : z.preprocess(blankToNull, d.nullable());
    }
  }
}

/** Reads the fields of a content type from a form, keyed by column name. */
export function readFields(type: ContentType, form: FormData) {
  const raw: Record<string, unknown> = {};
  for (const f of type.fields) {
    if (f.kind === "multiselect") raw[f.name] = form.getAll(f.name).map(String);
    else if (f.kind === "boolean") raw[f.name] = form.get(f.name) === "on";
    else raw[f.name] = form.get(f.name) ?? "";
  }
  const shape = Object.fromEntries(type.fields.map((f) => [f.name, fieldSchema(f)]));
  return z.object(shape).safeParse(raw);
}

// ---------------------------------------------------------------------------
// Child rows (sent as JSON from the rows editor)
// ---------------------------------------------------------------------------
const optionalText = (max: number) =>
  z.preprocess(blankToNull, z.string().trim().max(max, `Keep it under ${max} characters`).nullable());

export const ingredientRow = z.object({
  name: z.string().trim().min(1, "Name each ingredient").max(120),
  quantity: z.preprocess(blankToNull, z.coerce.number().positive("Quantity must be more than 0").max(99999).nullable()),
  unit: z.preprocess(blankToNull, z.enum(ingredientUnits).nullable()),
  note: optionalText(120),
  aisle: z.enum(aisleOptions.map((o) => o.value) as [string, ...string[]]).default("other"),
  allergens: z.array(z.enum(allergenOptions.map((o) => o.value) as [string, ...string[]])).default([]),
});

export const referenceRow = z.object({
  citation: z.string().trim().min(1, "Each reference needs a citation").max(500),
  url: z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .regex(/^https:\/\//, "Links must start with https://")
      .max(1000)
      .nullable(),
  ),
});

export const dayRow = z.object({
  title: z.string().trim().min(1, "Each day needs a title").max(120),
  prompt: z.string().trim().min(1, "Each day needs a prompt").max(1000),
  activity_id: z.preprocess(blankToNull, z.uuid().nullable()),
});

export const childSchemas = {
  ingredients: z.array(ingredientRow).max(60, "Up to 60 ingredients"),
  references: z.array(referenceRow).max(40, "Up to 40 references"),
  days: z.array(dayRow).min(1).max(30, "Up to 30 days"),
};

/** Turns validated rows into the shape the database helper expects (positions / day numbers). */
export function numberRows(kind: keyof typeof childSchemas, rows: Record<string, unknown>[]) {
  return rows.map((r, i) => (kind === "days" ? { ...r, day_number: i + 1 } : { ...r, position: i }));
}

/** Friendly messages for database rules an editor might hit. */
const constraintMessages: Record<string, string> = {
  recipes_published_allergens_reviewed: "Tick “Allergens reviewed” before publishing.",
  recipes_vegan_consistent: "A vegan recipe can’t contain milk, eggs, fish, crustaceans or molluscs.",
  recipes_vegetarian_consistent: "A vegetarian recipe can’t contain fish, crustaceans or molluscs.",
  recipes_gluten_free_consistent: "A gluten-free recipe can’t contain gluten.",
  recipes_dairy_free_consistent: "A dairy-free recipe can’t contain milk.",
  articles_published_is_reviewed: "Add who reviewed it and when before publishing.",
  natural_therapies_published_is_reviewed: "Add who reviewed it and when before publishing.",
  news_sources_kind_fields: "An RSS source needs a feed address; a Europe PMC source needs a query.",
  content_references_one_parent: "A reference belongs to exactly one item.",
  "references_required: add": "Add at least one reference before publishing.",
  "references_required: published": "Published content must keep at least one reference.",
  meal_plan_allergy_conflict: "That would put a recipe into a member’s meal plan that conflicts with their allergies.",
};

export function describeDbError(error: { code?: string; message: string; details?: string | null }) {
  if (error.code === "23505") {
    if (/slug/.test(error.message + (error.details ?? ""))) return "That slug is already used. Choose another.";
    if (/name/.test(error.message + (error.details ?? ""))) return "That name is already used.";
    return "Something with the same details already exists.";
  }
  if (error.code === "23514") {
    const named = Object.entries(constraintMessages).find(([name]) => error.message.includes(name));
    if (named) return named[1];
    // Our own triggers raise plain-English messages.
    if (!/violates check constraint/.test(error.message)) return error.message;
    return "That doesn’t meet the publishing rules for this type.";
  }
  if (error.code === "42501") return "You don’t have permission to do that.";
  if (error.code === "23503") return "That refers to something that no longer exists.";
  return null;
}
