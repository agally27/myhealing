import {
  affirmationCategories,
  affirmationCategoryLabels,
  articleTopics,
  evidenceInfo,
  evidenceLevels,
  topicLabels,
} from "@/features/discovery/options";
import { challengeThemes } from "@/features/engagement/options";
import { activityCategories } from "@/features/journey/catalogue";
import { aisleLabels, aisles, mealLabels, mealTypes } from "@/features/nutrition/options";
import { allergenOptions, dietaryOptions } from "@/features/preferences/options";
import { articlePath, challengePath, recipePath, therapyPath, activityPath } from "@/lib/routes";

/**
 * Every content type the admin portal can edit, described once. The same
 * definitions drive the forms (client) and validation (server); the database
 * constraints and Row Level Security remain the final word.
 */

export type Option = { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  kind: "text" | "slug" | "textarea" | "number" | "select" | "multiselect" | "boolean" | "date" | "url";
  required?: boolean;
  /** Max characters (text) or max value (number). */
  max?: number;
  min?: number;
  options?: readonly Option[];
  help?: string;
  rows?: number;
  /** Pre-filled value for new items. */
  default?: string | number | boolean | string[];
};

export type ChildKind = "ingredients" | "references" | "days";

export type ContentType = {
  key: string;
  table:
    | "activities"
    | "affirmations"
    | "recipes"
    | "articles"
    | "natural_therapies"
    | "challenges"
    | "audio_tracks"
    | "news_sources";
  label: string;
  singular: string;
  titleField: string;
  /** Has draft / published / archived. News sources use enabled instead. */
  statusful: boolean;
  fields: Field[];
  children?: ChildKind;
  audioUpload?: boolean;
  /** Where members see a published item. */
  publicPath?: (row: Record<string, unknown>) => string;
  /** Shown above the form: the rules this type must meet to publish. */
  publishRules?: string[];
};

const opts = <T extends string>(values: readonly T[], labels: Record<T, string>): Option[] =>
  values.map((v) => ({ value: v, label: labels[v] }));

const slug: Field = {
  name: "slug",
  label: "Slug (web address)",
  kind: "slug",
  required: true,
  max: 100,
  help: "Lowercase letters, numbers and hyphens, for example evening-wind-down.",
};

const reviewFields: Field[] = [
  {
    name: "reviewed_by",
    label: "Reviewed by",
    kind: "text",
    max: 160,
    help: "Name and qualification of the reviewer.",
  },
  { name: "reviewed_at", label: "Review date", kind: "date" },
];

const evidenceOptions = evidenceLevels.map((v) => ({ value: v, label: evidenceInfo[v].label }));

export const contentTypes: ContentType[] = [
  {
    key: "activities",
    table: "activities",
    label: "Activities",
    singular: "activity",
    titleField: "title",
    statusful: true,
    publicPath: (r) => activityPath(String(r.slug)),
    fields: [
      slug,
      { name: "title", label: "Title", kind: "text", required: true, max: 120 },
      { name: "summary", label: "Summary", kind: "textarea", required: true, max: 280, rows: 2 },
      {
        name: "instructions",
        label: "Instructions",
        kind: "textarea",
        required: true,
        max: 4000,
        rows: 8,
        help: "One step per line.",
      },
      { name: "category", label: "Category", kind: "select", required: true, options: activityCategories },
      { name: "duration_minutes", label: "Minutes", kind: "number", required: true, min: 1, max: 120, default: 10 },
      {
        name: "energy_required",
        label: "Energy needed",
        kind: "select",
        required: true,
        default: "low",
        options: [
          { value: "low", label: "Low" },
          { value: "medium", label: "Medium" },
          { value: "high", label: "High" },
        ],
      },
      {
        name: "best_time",
        label: "Best time",
        kind: "select",
        required: true,
        default: "any",
        options: [
          { value: "any", label: "Any time" },
          { value: "morning", label: "Morning" },
          { value: "midday", label: "Midday" },
          { value: "evening", label: "Evening" },
        ],
      },
    ],
  },
  {
    key: "affirmations",
    table: "affirmations",
    label: "Affirmations",
    singular: "affirmation",
    titleField: "body",
    statusful: true,
    fields: [
      { name: "body", label: "Affirmation", kind: "textarea", required: true, max: 280, rows: 2 },
      {
        name: "category",
        label: "Category",
        kind: "select",
        required: true,
        options: opts(affirmationCategories, affirmationCategoryLabels),
      },
    ],
  },
  {
    key: "challenges",
    table: "challenges",
    label: "Challenges",
    singular: "challenge",
    titleField: "title",
    statusful: true,
    children: "days",
    publicPath: (r) => challengePath(String(r.slug)),
    publishRules: ["Every day of the challenge needs a title and a prompt."],
    fields: [
      slug,
      { name: "title", label: "Title", kind: "text", required: true, max: 120 },
      { name: "summary", label: "Summary", kind: "textarea", required: true, max: 280, rows: 2 },
      { name: "description", label: "Description", kind: "textarea", required: true, max: 4000, rows: 6 },
      { name: "theme", label: "Theme", kind: "select", required: true, options: challengeThemes },
      { name: "duration_days", label: "Number of days", kind: "number", required: true, min: 3, max: 30, default: 7 },
    ],
  },
  {
    key: "recipes",
    table: "recipes",
    label: "Recipes",
    singular: "recipe",
    titleField: "title",
    statusful: true,
    children: "ingredients",
    publicPath: (r) => recipePath(String(r.slug)),
    publishRules: [
      "Declare each ingredient’s allergens; the recipe always includes them.",
      "Tick “Allergens reviewed” once you have checked every declaration against real product labels.",
      "Diet labels can’t contradict allergens (for example vegan with milk).",
    ],
    fields: [
      slug,
      { name: "title", label: "Title", kind: "text", required: true, max: 120 },
      { name: "summary", label: "Summary", kind: "textarea", required: true, max: 280, rows: 2 },
      {
        name: "method",
        label: "Method",
        kind: "textarea",
        required: true,
        max: 6000,
        rows: 8,
        help: "One step per line.",
      },
      { name: "tips", label: "Tips", kind: "textarea", max: 1000, rows: 2 },
      { name: "servings", label: "Servings", kind: "number", required: true, min: 1, max: 12, default: 2 },
      { name: "prep_minutes", label: "Prep minutes", kind: "number", required: true, min: 0, max: 480, default: 0 },
      { name: "cook_minutes", label: "Cook minutes", kind: "number", required: true, min: 0, max: 1440, default: 0 },
      {
        name: "meal_types",
        label: "Meals",
        kind: "multiselect",
        required: true,
        options: opts(mealTypes, mealLabels),
      },
      { name: "suitable_for", label: "Suitable for", kind: "multiselect", options: dietaryOptions },
      {
        name: "allergens",
        label: "Recipe allergens",
        kind: "multiselect",
        options: allergenOptions,
        help: "Ingredient allergens are added automatically. Add any others here (for example from a sauce).",
      },
      { name: "allergens_reviewed", label: "Allergens reviewed", kind: "boolean" },
      { name: "credit", label: "Credit", kind: "text", max: 200 },
    ],
  },
  {
    key: "articles",
    table: "articles",
    label: "Library articles",
    singular: "article",
    titleField: "title",
    statusful: true,
    children: "references",
    publicPath: (r) => articlePath(String(r.slug)),
    publishRules: [
      "A named reviewer and review date are required.",
      "If you set an evidence level, add at least one reference.",
    ],
    fields: [
      slug,
      { name: "title", label: "Title", kind: "text", required: true, max: 160 },
      { name: "summary", label: "Summary", kind: "textarea", required: true, max: 400, rows: 2 },
      {
        name: "body",
        label: "Body",
        kind: "textarea",
        required: true,
        max: 40000,
        rows: 16,
        help: "Plain text. Blank line between paragraphs, “## ” for headings, “- ” for bullet points.",
      },
      { name: "topic", label: "Topic", kind: "select", required: true, options: opts(articleTopics, topicLabels) },
      {
        name: "evidence_level",
        label: "Evidence level",
        kind: "select",
        options: evidenceOptions,
        help: "Leave empty only for pieces that make no health claims, such as lived experience.",
      },
      { name: "author_name", label: "Author", kind: "text", max: 120 },
      ...reviewFields,
      { name: "featured", label: "Featured", kind: "boolean" },
    ],
  },
  {
    key: "therapies",
    table: "natural_therapies",
    label: "Natural therapies",
    singular: "therapy",
    titleField: "name",
    statusful: true,
    children: "references",
    publicPath: (r) => therapyPath(String(r.slug)),
    publishRules: ["A named reviewer, review date and at least one reference are required."],
    fields: [
      slug,
      { name: "name", label: "Name", kind: "text", required: true, max: 120 },
      { name: "summary", label: "Summary", kind: "textarea", required: true, max: 400, rows: 2 },
      { name: "overview", label: "Overview", kind: "textarea", required: true, max: 8000, rows: 8 },
      { name: "evidence_level", label: "Evidence level", kind: "select", required: true, options: evidenceOptions },
      {
        name: "evidence_summary",
        label: "What the evidence says",
        kind: "textarea",
        required: true,
        max: 4000,
        rows: 6,
      },
      { name: "what_to_expect", label: "What to expect", kind: "textarea", max: 4000, rows: 4 },
      {
        name: "safety",
        label: "Safety",
        kind: "textarea",
        required: true,
        max: 4000,
        rows: 5,
        help: "Who should avoid it, interactions with medicines, side effects.",
      },
      { name: "practitioner_advice", label: "Finding a practitioner", kind: "textarea", max: 2000, rows: 3 },
      ...reviewFields,
    ],
  },
  {
    key: "audio",
    table: "audio_tracks",
    label: "Studio audio",
    singular: "recording",
    titleField: "title",
    statusful: true,
    audioUpload: true,
    publishRules: ["Upload the file first. Give a credit and licence for anything you didn’t record yourselves."],
    fields: [
      slug,
      { name: "title", label: "Title", kind: "text", required: true, max: 120 },
      { name: "description", label: "Description", kind: "textarea", required: true, max: 600, rows: 3 },
      {
        name: "studio",
        label: "Studio",
        kind: "select",
        required: true,
        options: [
          { value: "meditation", label: "Meditation" },
          { value: "sleep", label: "Sleep" },
          { value: "sound", label: "Sound" },
          { value: "breathing", label: "Breathing" },
        ],
      },
      { name: "credit", label: "Credit", kind: "text", max: 200 },
      { name: "licence", label: "Licence", kind: "text", max: 200 },
    ],
  },
  {
    key: "news-sources",
    table: "news_sources",
    label: "News sources",
    singular: "news source",
    titleField: "name",
    statusful: false,
    publishRules: [
      "Nothing is fetched until a source is enabled.",
      "Only turn on auto-publish for sources you trust; otherwise new items wait for review.",
    ],
    fields: [
      { name: "name", label: "Name", kind: "text", required: true, max: 120 },
      {
        name: "kind",
        label: "Type",
        kind: "select",
        required: true,
        options: [
          { value: "rss", label: "RSS or Atom feed" },
          { value: "europepmc", label: "Europe PMC search" },
        ],
      },
      {
        name: "category",
        label: "Shown under",
        kind: "select",
        required: true,
        options: [
          { value: "news", label: "News" },
          { value: "research", label: "Research" },
        ],
      },
      {
        name: "feed_url",
        label: "Feed address",
        kind: "url",
        max: 1000,
        help: "For RSS/Atom feeds. Must start with https://.",
      },
      { name: "query", label: "Europe PMC query", kind: "text", max: 1000, help: "For Europe PMC sources." },
      { name: "homepage", label: "Homepage", kind: "url", max: 1000 },
      { name: "enabled", label: "Enabled (fetched daily)", kind: "boolean" },
      { name: "auto_publish", label: "Auto-publish new items", kind: "boolean" },
    ],
  },
];

export const ingredientUnits = [
  "g",
  "kg",
  "ml",
  "l",
  "tsp",
  "tbsp",
  "cup",
  "pinch",
  "clove",
  "tin",
  "handful",
  "slice",
  "piece",
  "bunch",
] as const;
export const aisleOptions: Option[] = opts(aisles, aisleLabels);

export function contentType(key: string) {
  return contentTypes.find((t) => t.key === key) ?? null;
}

export const statusLabels = { draft: "Draft", published: "Published", archived: "Archived" } as const;
export type ContentStatus = keyof typeof statusLabels;
