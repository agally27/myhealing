import { normalise } from "./allergy";
import { type Aisle, aisles } from "./options";

export type ShoppingIngredient = {
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: string;
};

export type ShoppingSource = {
  /** Servings planned for this meal. */
  servings: number;
  recipe: { servings: number; ingredients: readonly ShoppingIngredient[] };
};

export type ShoppingLine = { name: string; quantity: number | null; unit: string | null; aisle: Aisle };

const countable = new Set(["piece", "tin", "clove", "slice", "bunch", "handful", "pinch"]);

/** Base units so kg and g (or l and ml) add together. */
function toBase(quantity: number, unit: string | null): { quantity: number; unit: string | null } {
  if (unit === "kg") return { quantity: quantity * 1000, unit: "g" };
  if (unit === "l") return { quantity: quantity * 1000, unit: "ml" };
  return { quantity, unit };
}

/** Round up to something you can buy or measure. */
export function roundForShopping(quantity: number, unit: string | null) {
  if (unit === "g" || unit === "ml") return Math.ceil(quantity / 5) * 5;
  if (unit === "tsp" || unit === "tbsp" || unit === "cup" || (unit && countable.has(unit)) || unit === null) {
    return Math.ceil(quantity * 2 - 1e-9) / 2;
  }
  return Math.round(quantity * 100) / 100;
}

/**
 * Combine the ingredients of planned meals into one list: scaled to the
 * servings planned, merged by name and unit, rounded up, grouped by aisle.
 */
export function buildShoppingList(sources: readonly ShoppingSource[]): ShoppingLine[] {
  const merged = new Map<string, { name: string; quantity: number | null; unit: string | null; aisle: Aisle }>();
  for (const { servings, recipe } of sources) {
    const factor = servings / Math.max(recipe.servings, 1);
    for (const ingredient of recipe.ingredients) {
      const base = ingredient.quantity == null ? null : toBase(ingredient.quantity * factor, ingredient.unit);
      const unit = base?.unit ?? ingredient.unit;
      const key = `${normalise(ingredient.name)}|${unit ?? ""}`;
      const aisle = (aisles as readonly string[]).includes(ingredient.aisle) ? (ingredient.aisle as Aisle) : "other";
      const existing = merged.get(key);
      if (existing) {
        existing.quantity =
          existing.quantity == null && base == null ? null : (existing.quantity ?? 0) + (base?.quantity ?? 0);
      } else {
        merged.set(key, { name: ingredient.name, quantity: base?.quantity ?? null, unit, aisle });
      }
    }
  }
  return [...merged.values()]
    .map((line) => ({
      ...line,
      quantity: line.quantity == null ? null : roundForShopping(line.quantity, line.unit),
    }))
    .sort((a, b) => aisles.indexOf(a.aisle) - aisles.indexOf(b.aisle) || a.name.localeCompare(b.name));
}

const fractions: Record<string, string> = { "0.5": "½", "0.25": "¼", "0.75": "¾" };

/** "400 g", "1.2 kg", "½ tin", "2 cloves". */
export function formatQuantity(quantity: number | null, unit: string | null) {
  if (quantity == null) return "";
  let q = quantity;
  let u = unit;
  if (u === "g" && q >= 1000) [q, u] = [q / 1000, "kg"];
  if (u === "ml" && q >= 1000) [q, u] = [q / 1000, "l"];
  const whole = Math.floor(q);
  const rest = Math.round((q - whole) * 100) / 100;
  const metric = u === "g" || u === "kg" || u === "ml" || u === "l";
  const text =
    !metric && fractions[String(rest)] !== undefined
      ? `${whole > 0 ? whole : ""}${fractions[String(rest)]}`
      : String(Math.round(q * 100) / 100);
  if (!u || u === "piece") return text;
  const plural = q > 1 && countable.has(u) ? (u === "pinch" ? "pinches" : `${u}s`) : u;
  return `${text} ${plural}`;
}
