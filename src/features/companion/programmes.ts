import { z } from "zod";
import { addDays } from "@/lib/dates";
import { excerpt } from "./context";

export const programmeDurations = [7, 14, 30] as const;
export type ProgrammeDuration = (typeof programmeDurations)[number];

export const programmeRequestSchema = z.object({
  focus: z
    .string()
    .trim()
    .min(3, "Tell us a little about what you'd like to focus on.")
    .max(200, "Please keep this under 200 characters."),
  durationDays: z.coerce
    .number()
    .refine(
      (n): n is ProgrammeDuration => (programmeDurations as readonly number[]).includes(n),
      "Choose 7, 14 or 30 days.",
    ),
});

/** What the model returns. Lengths and day numbering are enforced by `normaliseProgramme`. */
export const generatedProgrammeSchema = z.object({
  title: z.string(),
  summary: z.string(),
  days: z.array(
    z.object({
      day: z.number().int(),
      title: z.string(),
      guidance: z.string(),
      activitySlug: z.string().nullable(),
    }),
  ),
});
export type GeneratedProgramme = z.infer<typeof generatedProgrammeSchema>;

export type ProgrammeDraft = {
  title: string;
  summary: string;
  days: { day: number; title: string; guidance: string; activitySlug: string | null }[];
};

/**
 * Accept a generated programme only if it covers every day exactly once.
 * Activity slugs not in the published library are dropped (set to null).
 */
export function normaliseProgramme(
  raw: GeneratedProgramme,
  durationDays: number,
  librarySlugs: ReadonlySet<string>,
): ProgrammeDraft | null {
  const byDay = new Map<number, GeneratedProgramme["days"][number]>();
  for (const day of raw.days) {
    if (day.day >= 1 && day.day <= durationDays && !byDay.has(day.day) && day.title.trim() && day.guidance.trim()) {
      byDay.set(day.day, day);
    }
  }
  if (byDay.size !== durationDays || !raw.title.trim() || !raw.summary.trim()) return null;
  return {
    title: excerpt(raw.title, 120),
    summary: excerpt(raw.summary, 600),
    days: Array.from({ length: durationDays }, (_, i) => {
      const day = byDay.get(i + 1)!;
      return {
        day: i + 1,
        title: excerpt(day.title, 120),
        guidance: excerpt(day.guidance, 1200),
        activitySlug: day.activitySlug && librarySlugs.has(day.activitySlug) ? day.activitySlug : null,
      };
    }),
  };
}

/** Calendar date for each programme day, starting on `startDate` as day 1. */
export function programmeDayDate(startDate: string, dayNumber: number) {
  return addDays(startDate, dayNumber - 1);
}

export function simulatedProgramme(durationDays: number, focus: string, slugs: string[]): GeneratedProgramme {
  return {
    title: `[Simulated] ${focus.slice(0, 60)}`,
    summary: "A simulated programme generated in test mode. No real planning has been done.",
    days: Array.from({ length: durationDays }, (_, i) => ({
      day: i + 1,
      title: `Simulated day ${i + 1}`,
      guidance: "Placeholder guidance while no AI provider is connected.",
      activitySlug: slugs.length ? slugs[i % slugs.length] : null,
    })),
  };
}
