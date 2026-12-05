import { Clock, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { dietaryOptions } from "@/features/preferences/options";
import { type AllergyConflict, describeConflicts } from "../allergy";
import { totalMinutes } from "../options";

const dietLabels = new Map<string, string>(dietaryOptions.map((o) => [o.value, o.label]));

export function RecipeTime({ recipe }: { recipe: { prep_minutes: number; cook_minutes: number } }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <Clock className="size-3.5" aria-hidden="true" /> {totalMinutes(recipe)} min
    </span>
  );
}

export function DietBadges({ diets }: { diets: readonly string[] }) {
  if (diets.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Suitable for">
      {diets.map((d) => (
        <li key={d}>
          <Badge variant="secondary">{dietLabels.get(d) ?? d}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** A prominent, plain warning. Never colour alone: icon and words too. */
export function AllergyWarning({ conflicts }: { conflicts: AllergyConflict[] }) {
  if (conflicts.length === 0) return null;
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-(--radius) border border-destructive/40 bg-destructive/10 p-4 text-sm"
      data-testid="allergy-warning"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-semibold">Not suitable for your allergies</p>
        <ul className="list-disc pl-4">
          {describeConflicts(conflicts).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-muted-foreground">It won’t be suggested to you or added to your meal plan.</p>
      </div>
    </div>
  );
}
