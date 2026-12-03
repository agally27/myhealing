import { z } from "zod";
import { entryTypeValues } from "./entry-types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");

export function parseTags(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const tag = part.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, " ");
    if (tag && tag.length <= 40) seen.add(tag);
  }
  return [...seen];
}

export const entrySchema = z.object({
  entryDate: isoDate,
  entryType: z.enum(entryTypeValues).default("free"),
  title: z
    .string()
    .trim()
    .max(160, "Keep the title under 160 characters")
    .optional()
    .transform((v) => v || null),
  body: z.string().trim().min(1, "Write a few words first").max(20000, "Entries can be up to 20,000 characters"),
  mood: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(1).max(5).nullable()),
  isPrivate: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  tags: z
    .string()
    .optional()
    .transform(parseTags)
    .refine((t) => t.length <= 10, "Use up to 10 tags"),
});

export type EntryInput = z.infer<typeof entrySchema>;

export const journalFilterSchema = z.object({
  q: z.string().trim().max(200).optional().catch(undefined),
  tag: z.string().trim().toLowerCase().max(40).optional().catch(undefined),
  favourites: z.literal("1").optional().catch(undefined),
  date: isoDate.optional().catch(undefined),
  view: z.enum(["list", "calendar"]).optional().catch(undefined),
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional()
    .catch(undefined),
});

export type JournalFilters = z.infer<typeof journalFilterSchema>;
