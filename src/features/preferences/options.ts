/**
 * Canonical option catalogues for personalisation. Stored values are the
 * `value` slugs; labels are presentation only. Shared by onboarding, profile
 * settings and (later) the recommendation engine.
 */
export type Option<V extends string = string> = { value: V; label: string; description?: string };

export const goalCategories = [
  "sleep",
  "stress",
  "movement",
  "nutrition",
  "mindfulness",
  "emotional",
  "energy",
  "growth",
  "other",
] as const;
export type GoalCategory = (typeof goalCategories)[number];

export const goalTemplates: readonly (Option & { category: GoalCategory })[] = [
  { value: "sleep", label: "Sleep more restfully", category: "sleep" },
  { value: "calm", label: "Feel calmer day to day", category: "stress" },
  { value: "move", label: "Move my body more gently", category: "movement" },
  { value: "nourish", label: "Nourish myself well", category: "nutrition" },
  { value: "present", label: "Be more present", category: "mindfulness" },
  { value: "emotions", label: "Understand my emotions", category: "emotional" },
  { value: "energy", label: "Have more energy", category: "energy" },
  { value: "growth", label: "Grow and reflect", category: "growth" },
];

export const interestOptions = [
  { value: "breathing", label: "Breathing" },
  { value: "meditation", label: "Meditation" },
  { value: "yoga", label: "Yoga" },
  { value: "sleep", label: "Sleep" },
  { value: "nutrition", label: "Nutrition" },
  { value: "gut-health", label: "Gut health" },
  { value: "journaling", label: "Journaling" },
  { value: "nature", label: "Time in nature" },
  { value: "sound", label: "Sound & music" },
  { value: "natural-therapies", label: "Natural therapies" },
  { value: "personal-growth", label: "Personal growth" },
  { value: "affirmations", label: "Affirmations" },
] as const satisfies readonly Option[];

export const activityLevelOptions = [
  { value: "low", label: "Mostly still", description: "Desk-based days, little movement" },
  { value: "moderate", label: "Gently active", description: "Some walking or light exercise" },
  { value: "high", label: "Very active", description: "Regular exercise or physical work" },
] as const satisfies readonly Option[];

export const preferredTimeOptions = [
  { value: "morning", label: "Mornings" },
  { value: "midday", label: "Middle of the day" },
  { value: "evening", label: "Evenings" },
  { value: "flexible", label: "It varies" },
] as const satisfies readonly Option[];

export const dailyMinuteOptions = [5, 10, 15, 20, 30, 45, 60] as const;

export const experienceOptions = [
  { value: "none", label: "New to it" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Some experience" },
  { value: "advanced", label: "Experienced" },
] as const satisfies readonly Option[];

export const dietaryOptions = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "pescatarian", label: "Pescatarian" },
  { value: "gluten-free", label: "Gluten-free" },
  { value: "dairy-free", label: "Dairy-free" },
  { value: "low-fodmap", label: "Low FODMAP" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
] as const satisfies readonly Option[];

/** The 14 allergens UK food law requires to be declared (Food Standards Agency). */
export const allergenOptions = [
  { value: "celery", label: "Celery" },
  { value: "gluten", label: "Cereals containing gluten" },
  { value: "crustaceans", label: "Crustaceans" },
  { value: "eggs", label: "Eggs" },
  { value: "fish", label: "Fish" },
  { value: "lupin", label: "Lupin" },
  { value: "milk", label: "Milk" },
  { value: "molluscs", label: "Molluscs" },
  { value: "mustard", label: "Mustard" },
  { value: "tree-nuts", label: "Tree nuts" },
  { value: "peanuts", label: "Peanuts" },
  { value: "sesame", label: "Sesame" },
  { value: "soya", label: "Soya" },
  { value: "sulphites", label: "Sulphur dioxide / sulphites" },
] as const satisfies readonly Option[];

export const preferredActivityOptions = [
  { value: "breathing", label: "Breathwork" },
  { value: "meditation", label: "Meditation" },
  { value: "yoga", label: "Yoga" },
  { value: "walking", label: "Walking" },
  { value: "stretching", label: "Stretching" },
  { value: "journaling", label: "Journaling" },
  { value: "cooking", label: "Cooking" },
  { value: "sound", label: "Listening & sound" },
  { value: "reading", label: "Reading" },
] as const satisfies readonly Option[];

export const contentFormatOptions = [
  { value: "articles", label: "Articles" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "podcasts", label: "Podcasts" },
  { value: "tips", label: "Short tips" },
] as const satisfies readonly Option[];

export const aiPermissionScopes = [
  { value: "allow_mood", label: "Mood, energy & stress check-ins" },
  { value: "allow_goals", label: "Wellness goals" },
  { value: "allow_preferences", label: "Preferences & interests" },
  { value: "allow_sleep", label: "Sleep records" },
  { value: "allow_activity", label: "Activity history" },
  { value: "allow_journal", label: "Journal entries", description: "Only the most relevant excerpts are ever shared." },
] as const satisfies readonly Option[];

export type AiPermissionScope = (typeof aiPermissionScopes)[number]["value"];

export const valuesOf = <T extends readonly { value: string }[]>(options: T) =>
  options.map((o) => o.value) as [T[number]["value"], ...T[number]["value"][]];
