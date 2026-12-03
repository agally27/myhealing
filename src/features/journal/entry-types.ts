/** Journal entry types and the gentle prompt each one offers. */
export const entryTypes = [
  { value: "free", label: "Free writing", prompt: "What's on your mind? There's no right way to do this." },
  { value: "daily", label: "Daily reflection", prompt: "How was today? What stood out, big or small?" },
  { value: "gratitude", label: "Gratitude", prompt: "What are three things you feel grateful for today?" },
  {
    value: "morning",
    label: "Morning pages",
    prompt: "How would you like to feel today? What would make it a good day?",
  },
  {
    value: "evening",
    label: "Evening wind-down",
    prompt: "What went well today? Is there anything you can set down before sleep?",
  },
  {
    value: "emotional",
    label: "Emotional check-in",
    prompt: "What are you feeling right now, and where do you notice it in your body?",
  },
  { value: "growth", label: "Personal growth", prompt: "What have you learned about yourself lately?" },
] as const;

export type EntryType = (typeof entryTypes)[number]["value"];

export const entryTypeValues = entryTypes.map((t) => t.value) as [EntryType, ...EntryType[]];

export function entryTypeLabel(value: string) {
  return entryTypes.find((t) => t.value === value)?.label ?? "Journal";
}

export const MAX_PHOTOS_PER_ENTRY = 6;
/** Upper bound for an (already resized) upload. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
