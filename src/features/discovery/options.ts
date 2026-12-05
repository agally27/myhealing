export const evidenceLevels = ["strong", "moderate", "emerging", "traditional", "insufficient"] as const;
export type EvidenceLevel = (typeof evidenceLevels)[number];

export const evidenceInfo: Record<EvidenceLevel, { label: string; description: string }> = {
  strong: {
    label: "Strong evidence",
    description: "Several good-quality studies, usually brought together in systematic reviews, point the same way.",
  },
  moderate: {
    label: "Moderate evidence",
    description: "Some good-quality studies suggest a benefit, but results are mixed or limited to certain groups.",
  },
  emerging: {
    label: "Emerging evidence",
    description: "Early, small or short studies. Not enough to be confident yet.",
  },
  traditional: {
    label: "Traditional use",
    description: "A long history of use, but little research testing whether it works.",
  },
  insufficient: {
    label: "Insufficient evidence",
    description: "There isn’t enough research to say, or good studies haven’t found a benefit.",
  },
};

export const articleTopics = [
  "mind",
  "body",
  "sleep",
  "nutrition",
  "movement",
  "relationships",
  "stress",
  "lived-experience",
  "research-explained",
] as const;
export type ArticleTopic = (typeof articleTopics)[number];

export const topicLabels: Record<ArticleTopic, string> = {
  mind: "Mind",
  body: "Body",
  sleep: "Sleep",
  nutrition: "Nutrition",
  movement: "Movement",
  relationships: "Relationships",
  stress: "Stress",
  "lived-experience": "Lived experience",
  "research-explained": "Research explained",
};

export const studyTypeLabels: Record<string, string> = {
  "meta-analysis": "Meta-analysis",
  "systematic-review": "Systematic review",
  "randomised-trial": "Randomised trial",
  review: "Review",
  observational: "Observational study",
  preprint: "Preprint: not yet peer reviewed",
  other: "Research summary",
};

/** Rough guide to how much weight a single item of research can bear. */
export const studyTypeNotes: Record<string, string> = {
  "meta-analysis": "Combines the results of several studies.",
  "systematic-review": "Brings together all the research on a question.",
  "randomised-trial": "One trial. Findings need confirming by others.",
  review: "A summary of research, not a systematic one.",
  observational: "Shows a link, which doesn’t prove cause.",
  preprint: "Not yet checked by other scientists. Treat with caution.",
  other: "A summary of research.",
};

export const affirmationCategories = [
  "general",
  "self-compassion",
  "calm",
  "confidence",
  "gratitude",
  "growth",
  "rest",
  "body",
] as const;
export type AffirmationCategory = (typeof affirmationCategories)[number];

export const affirmationCategoryLabels: Record<AffirmationCategory, string> = {
  general: "Everyday",
  "self-compassion": "Self-compassion",
  calm: "Calm",
  confidence: "Confidence",
  gratitude: "Gratitude",
  growth: "Growth",
  rest: "Rest",
  body: "Body",
};

export const cardThemes = ["sand", "sage", "night"] as const;
export type CardTheme = (typeof cardThemes)[number];
export const cardThemeLabels: Record<CardTheme, string> = { sand: "Sand", sage: "Sage", night: "Night" };

export const cardFormats = ["square", "story"] as const;
export type CardFormat = (typeof cardFormats)[number];
export const cardFormatLabels: Record<CardFormat, string> = { square: "Square (posts)", story: "Tall (stories)" };

export function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

/** Reading time at a gentle 200 words a minute. */
export function readingMinutes(text: string) {
  return Math.max(1, Math.round(text.trim().split(/\s+/).length / 200));
}

export function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`;
}

/** e.g. "4 December 2026" (UK time). Accepts an ISO timestamp or a date key. */
export function formatDay(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  }).format(date);
}
