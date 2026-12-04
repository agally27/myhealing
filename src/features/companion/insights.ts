import { z } from "zod";
import { excerpt } from "./context";

export const INSIGHT_PERIOD_DAYS = 14;
export const INSIGHT_MAX_ENTRIES = 20;
export const INSIGHT_ENTRY_CHARS = 700;
export const INSIGHT_MIN_ENTRIES = 2;

/** Schema the model fills in. Kept simple; lengths are enforced by `normaliseInsight`. */
export const insightSchema = z.object({
  summary: z.string(),
  themes: z.array(z.object({ title: z.string(), observation: z.string() })),
  suggestions: z.array(z.string()),
  needsSupport: z.boolean(),
});
export type Insight = z.infer<typeof insightSchema>;

/** Schema for reading saved insights back from the database. */
export const storedInsightSchema = insightSchema.extend({ simulated: z.boolean().optional() });

const clip = (text: string, max: number) => excerpt(text, max);

export function normaliseInsight(insight: Insight): Insight {
  return {
    summary: clip(insight.summary, 600),
    themes: insight.themes
      .filter((t) => t.title.trim() && t.observation.trim())
      .slice(0, 4)
      .map((t) => ({ title: clip(t.title, 80), observation: clip(t.observation, 300) })),
    suggestions: insight.suggestions
      .filter((s) => s.trim())
      .slice(0, 3)
      .map((s) => clip(s, 200)),
    needsSupport: insight.needsSupport,
  };
}

type Entry = { entry_date: string; title: string | null; body: string; mood: number | null };

/** Entries as shown to the model: dated, truncated, oldest first. */
export function formatEntriesForInsight(entries: Entry[]): string {
  return [...entries]
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date))
    .slice(-INSIGHT_MAX_ENTRIES)
    .map(
      (e) =>
        `<entry date="${e.entry_date}"${e.mood ? ` mood="${e.mood}/5"` : ""}>${e.title ? `${e.title}: ` : ""}${excerpt(e.body, INSIGHT_ENTRY_CHARS)}</entry>`,
    )
    .join("\n");
}

export function simulatedInsight(entryCount: number): Insight {
  return {
    summary: `[Simulated reflection — test mode] Based on ${entryCount} entries. No real analysis has been done.`,
    themes: [
      { title: "Simulated theme", observation: "This placeholder stands in while no AI provider is connected." },
    ],
    suggestions: ["Simulated suggestion: take a few slow breaths."],
    needsSupport: false,
  };
}
