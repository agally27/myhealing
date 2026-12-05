import { allergenOptions } from "@/features/preferences/options";

/**
 * Allergy and diet checks for recipes. These must never let a conflicting
 * food through, so they fail closed:
 *
 * - A known allergen conflicts if the recipe or any ingredient declares it,
 *   OR if an ingredient name (or the title) contains a keyword for it, even
 *   when the declaration is missing. Keyword hits are reported so an editor
 *   can fix the declaration.
 * - A custom allergy (free text such as "kiwi") conflicts if it appears in
 *   the title or any ingredient name.
 * - A recipe with no ingredients can't be checked, so it conflicts with any
 *   allergy.
 *
 * The database applies its own check when a recipe is planned (see the
 * nutrition migration); this one also covers browsing and AI suggestions.
 */

export type AllergenKey = (typeof allergenOptions)[number]["value"];

export type CheckableRecipe = {
  title: string;
  allergens: readonly string[];
  suitable_for?: readonly string[];
  ingredients: readonly { name: string; allergens: readonly string[] }[];
};

export type AllergyConflict = {
  /** The allergen key or custom term from the member's list. */
  allergy: string;
  label: string;
  reason: "declared" | "ingredient" | "unverified";
  /** The ingredient that matched, for keyword and custom matches. */
  match?: string;
};

const allergenLabels = new Map<string, string>(allergenOptions.map((o) => [o.value, o.label]));
export const isKnownAllergen = (value: string): value is AllergenKey => allergenLabels.has(value);
export const allergenLabel = (value: string) => allergenLabels.get(value) ?? value;

/**
 * Words that signal an allergen in an ingredient name. Deliberately broad:
 * a false alarm hides a recipe; a miss could harm someone.
 */
const allergenKeywords: Record<AllergenKey, string[]> = {
  celery: ["celery", "celeriac", "celery salt"],
  gluten: [
    "wheat",
    "flour",
    "bread",
    "breadcrumb",
    "pasta",
    "spaghetti",
    "penne",
    "macaroni",
    "lasagne",
    "noodle",
    "couscous",
    "bulgur",
    "bulgar",
    "semolina",
    "barley",
    "rye",
    "spelt",
    "kamut",
    "oat",
    "oats",
    "porridge",
    "soy sauce",
    "pastry",
    "tortilla",
    "wrap",
    "pitta",
    "naan",
    "bagel",
    "seitan",
    "malt",
    "beer",
    "cracker",
    "biscuit",
    "cake",
    "crumpet",
    "muffin",
    "farro",
    "freekeh",
    "durum",
    "gnocchi",
    "stuffing",
    "roux",
  ],
  crustaceans: ["prawn", "shrimp", "crab", "lobster", "crayfish", "langoustine", "scampi", "shellfish"],
  eggs: ["egg", "mayonnaise", "mayo", "meringue", "aioli", "hollandaise", "brioche", "egg noodle"],
  fish: [
    "fish",
    "salmon",
    "tuna",
    "cod",
    "haddock",
    "mackerel",
    "sardine",
    "anchovy",
    "anchovies",
    "trout",
    "pollock",
    "plaice",
    "sea bass",
    "hake",
    "kipper",
    "herring",
    "pilchard",
    "sole",
    "monkfish",
    "worcestershire",
    "fish sauce",
    "caesar",
  ],
  lupin: ["lupin", "lupine"],
  milk: [
    "milk",
    "butter",
    "cheese",
    "cheddar",
    "mozzarella",
    "parmesan",
    "feta",
    "halloumi",
    "ricotta",
    "mascarpone",
    "cream",
    "yoghurt",
    "yogurt",
    "ghee",
    "whey",
    "casein",
    "creme fraiche",
    "paneer",
    "custard",
    "kefir",
    "buttermilk",
    "quark",
    "brie",
    "camembert",
    "stilton",
    "gouda",
    "ice cream",
    "lactose",
    "fromage",
  ],
  molluscs: [
    "mussel",
    "oyster",
    "squid",
    "clam",
    "scallop",
    "octopus",
    "cockle",
    "whelk",
    "calamari",
    "snail",
    "escargot",
    "cuttlefish",
    "shellfish",
  ],
  mustard: ["mustard"],
  "tree-nuts": [
    "almond",
    "cashew",
    "walnut",
    "hazelnut",
    "pecan",
    "pistachio",
    "brazil nut",
    "macadamia",
    "pine nut",
    "praline",
    "marzipan",
    "frangipane",
    "nut",
    "nuts",
    "mixed nuts",
    "nut butter",
    "gianduja",
    "nutella",
  ],
  peanuts: ["peanut", "groundnut", "monkey nut", "satay", "arachis"],
  sesame: ["sesame", "tahini", "halva", "halvah", "zaatar", "hummus", "houmous", "gomasio"],
  soya: ["soy", "soya", "tofu", "tempeh", "edamame", "miso", "tamari", "soybean"],
  sulphites: [
    "sulphite",
    "sulfite",
    "sulphur dioxide",
    "wine",
    "vinegar",
    "dried apricot",
    "dried fruit",
    "raisin",
    "sultana",
    "currant",
    "cider",
    "prosecco",
    "beer",
  ],
};

/**
 * Phrases that contain an allergen keyword but aren't that allergen. Removed
 * only for that allergen: "almond milk" is not milk, but is still a tree nut.
 */
const keywordExceptions: Partial<Record<AllergenKey, string[]>> = {
  milk: [
    "coconut milk",
    "coconut cream",
    "oat milk",
    "soya milk",
    "soy milk",
    "almond milk",
    "rice milk",
    "cashew milk",
    "hazelnut milk",
    "peanut butter",
    "almond butter",
    "cashew butter",
    "nut butter",
    "cocoa butter",
    "butter bean",
    "butter beans",
    "cream of tartar",
    "creamed coconut",
    "shea butter",
  ],
  gluten: [
    "buckwheat flour",
    "rice flour",
    "gram flour",
    "chickpea flour",
    "cornflour",
    "corn flour",
    "coconut flour",
    "almond flour",
    "potato flour",
    "tapioca flour",
    "rice noodle",
    "rice noodles",
    "gluten-free",
  ],
  eggs: ["eggplant", "egg-free"],
};

const diets = ["vegetarian", "vegan", "pescatarian", "gluten-free", "dairy-free", "low-fodmap", "halal", "kosher"];

const meatKeywords = [
  "chicken",
  "beef",
  "pork",
  "lamb",
  "mutton",
  "bacon",
  "ham",
  "sausage",
  "turkey",
  "duck",
  "goose",
  "mince",
  "chorizo",
  "salami",
  "pancetta",
  "prosciutto",
  "gelatine",
  "gelatin",
  "lard",
  "suet",
  "venison",
  "veal",
  "steak",
  "pepperoni",
  "black pudding",
  "liver",
  "rabbit",
  "pheasant",
  "meat",
];

/** Lower-case, strip accents and punctuation, collapse spaces. */
export function normalise(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-word match, allowing simple plurals ("egg" matches "eggs", "anchovy" matches "anchovies"). */
function containsWord(haystack: string, word: string) {
  const w = normalise(word);
  if (!w) return false;
  const stem = w.endsWith("y") ? `${escape(w.slice(0, -1))}(?:y|ies)` : `${escape(w)}(?:s|es)?`;
  return new RegExp(`(?:^| )${stem}(?= |$)`).test(haystack);
}

function stripExceptions(text: string, allergen: AllergenKey) {
  let out = ` ${text} `;
  for (const phrase of keywordExceptions[allergen] ?? []) {
    out = out.replaceAll(` ${normalise(phrase)} `, " ").replaceAll(` ${normalise(phrase)}s `, " ");
  }
  return out.trim();
}

/** Which known allergens an ingredient name suggests, from keywords alone. */
export function allergensInText(text: string): AllergenKey[] {
  const base = normalise(text);
  return (Object.keys(allergenKeywords) as AllergenKey[]).filter((allergen) => {
    const cleaned = stripExceptions(base, allergen);
    return allergenKeywords[allergen].some((k) => containsWord(cleaned, k));
  });
}

/** Singular form of a simple English plural ("strawberries" → "strawberry", "kiwis" → "kiwi"). */
function singular(word: string) {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("oes") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
  return word;
}

/** Free-text allergy terms match anywhere in the text, singular or plural (normalised). */
function containsTerm(text: string, term: string) {
  const t = normalise(term);
  if (!t) return false;
  const haystack = normalise(text);
  const forms = new Set([t, singular(t)]);
  return [...forms].some((form) => haystack.includes(form) || containsWord(haystack, form));
}

/** Every way this recipe conflicts with the member's allergies. Empty means safe. */
export function allergyConflicts(recipe: CheckableRecipe, allergies: readonly string[]): AllergyConflict[] {
  const conflicts: AllergyConflict[] = [];
  const wanted = Array.from(new Set(allergies.map((a) => a.trim()).filter(Boolean)));
  if (wanted.length === 0) return conflicts;

  if (recipe.ingredients.length === 0) {
    return wanted.map((allergy) => ({ allergy, label: allergenLabel(allergy), reason: "unverified" as const }));
  }

  const texts = [...recipe.ingredients.map((i) => i.name), recipe.title];
  for (const allergy of wanted) {
    const label = allergenLabel(allergy);
    if (isKnownAllergen(allergy)) {
      if (recipe.allergens.includes(allergy) || recipe.ingredients.some((i) => i.allergens.includes(allergy))) {
        conflicts.push({ allergy, label, reason: "declared" });
        continue;
      }
      const hit = texts.find((t) => allergensInText(t).includes(allergy));
      if (hit) conflicts.push({ allergy, label, reason: "ingredient", match: hit });
    } else {
      const hit = texts.find((t) => containsTerm(t, allergy));
      if (hit) conflicts.push({ allergy, label: allergy, reason: "ingredient", match: hit });
    }
  }
  return conflicts;
}

export const isSafeFor = (recipe: CheckableRecipe, allergies: readonly string[]) =>
  allergyConflicts(recipe, allergies).length === 0;

/**
 * Does the recipe suit a diet? Requires the editor's label AND no ingredient
 * that contradicts it. Diets we can't verify from ingredients (halal, kosher,
 * low FODMAP) rely on the label alone.
 */
export function suitsDiet(recipe: CheckableRecipe, diet: string): boolean {
  if (!diets.includes(diet)) return true;
  const labelled = recipe.suitable_for?.includes(diet) ?? false;
  if (!labelled) return false;
  const texts = recipe.ingredients.map((i) => normalise(i.name));
  const declared = new Set([...recipe.allergens, ...recipe.ingredients.flatMap((i) => i.allergens)]);
  const keywordAllergens = new Set(recipe.ingredients.flatMap((i) => allergensInText(i.name)));
  const has = (a: AllergenKey) => declared.has(a) || keywordAllergens.has(a);
  const hasMeat = texts.some((t) => meatKeywords.some((k) => containsWord(t, k)));
  const hasSeafood = has("fish") || has("crustaceans") || has("molluscs");
  switch (diet) {
    case "vegan":
      return !hasMeat && !hasSeafood && !has("milk") && !has("eggs") && !texts.some((t) => containsWord(t, "honey"));
    case "vegetarian":
      return !hasMeat && !hasSeafood;
    case "pescatarian":
      return !hasMeat;
    case "gluten-free":
      return !has("gluten");
    case "dairy-free":
      return !has("milk");
    default:
      return true;
  }
}

export const suitsDiets = (recipe: CheckableRecipe, memberDiets: readonly string[]) =>
  memberDiets.every((d) => suitsDiet(recipe, d));

/** Plain-English summary for a warning banner. */
export function describeConflicts(conflicts: AllergyConflict[]) {
  return conflicts.map((c) =>
    c.reason === "declared"
      ? `Contains ${c.label.toLowerCase()}`
      : c.reason === "unverified"
        ? `Ingredients not listed, so we can’t check for ${c.label.toLowerCase()}`
        : `May contain ${c.label.toLowerCase()} (${c.match})`,
  );
}
