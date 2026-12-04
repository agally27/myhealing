import { z } from "zod";
import type { PlannedSuggestion } from "./engine";

/** What the model returns when asked to choose today's activities. */
export const aiPlanSchema = z.object({
  picks: z.array(z.object({ slug: z.string(), reason: z.string() })),
});
export type AiPlan = z.infer<typeof aiPlanSchema>;

export const AI_CANDIDATE_COUNT = 12;

/**
 * Accept the model's picks only where they obey the same rules as the
 * rule-based planner: candidates only, no repeats, one per category, within
 * the time budget, at most `maxItems`. Returns [] if nothing valid remains.
 */
export function applyAiPlan(
  plan: AiPlan,
  candidates: PlannedSuggestion[],
  options: { budget: number; maxItems: number },
): PlannedSuggestion[] {
  const bySlug = new Map(candidates.map((c) => [c.activity.slug, c]));
  const chosen: PlannedSuggestion[] = [];
  const categories = new Set<string>();
  let minutes = 0;
  for (const pick of plan.picks) {
    if (chosen.length >= options.maxItems) break;
    const candidate = bySlug.get(pick.slug);
    if (!candidate || categories.has(candidate.activity.category)) continue;
    if (minutes + candidate.activity.duration_minutes > options.budget && chosen.length > 0) continue;
    const reason = pick.reason.replace(/\s+/g, " ").trim().slice(0, 140) || candidate.reason;
    chosen.push({ ...candidate, reason });
    categories.add(candidate.activity.category);
    minutes += candidate.activity.duration_minutes;
    bySlug.delete(pick.slug);
  }
  return chosen;
}

/** The candidate list as shown to the model. */
export function describeCandidates(candidates: PlannedSuggestion[]) {
  return candidates
    .map(
      (c) =>
        `- ${c.activity.slug}: "${c.activity.title}" (${c.activity.category}, ${c.activity.duration_minutes} min, ${c.activity.energy_required} energy, best ${c.activity.best_time})`,
    )
    .join("\n");
}
