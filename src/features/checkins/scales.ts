export type ScaleKey = "mood" | "energy" | "stress" | "sleepQuality";

export type Scale = {
  key: ScaleKey;
  label: string;
  question: string;
  steps: readonly [string, string, string, string, string];
};

/** 1–5 self-reported scales. Words, not numbers, keep it human. */
export const scales: readonly Scale[] = [
  { key: "mood", label: "Mood", question: "How are you feeling?", steps: ["Low", "Flat", "Okay", "Good", "Bright"] },
  {
    key: "energy",
    label: "Energy",
    question: "How is your energy?",
    steps: ["Drained", "Low", "Steady", "Good", "Vibrant"],
  },
  {
    key: "stress",
    label: "Stress",
    question: "How stressed do you feel?",
    steps: ["Calm", "Light", "Moderate", "High", "Very high"],
  },
  {
    key: "sleepQuality",
    label: "Sleep",
    question: "How did you sleep?",
    steps: ["Poor", "Restless", "Okay", "Good", "Restful"],
  },
];

export function scaleLabel(key: ScaleKey, value: number | null | undefined) {
  if (!value) return null;
  return scales.find((s) => s.key === key)?.steps[value - 1] ?? null;
}

/** When a check-in suggests someone is struggling, we gently surface support. */
export function suggestsSupport(checkin: { mood: number; stress: number }) {
  return checkin.mood <= 1 || checkin.stress >= 5;
}
