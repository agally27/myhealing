export const onboardingSteps = [
  "welcome",
  "goals",
  "interests",
  "lifestyle",
  "experience",
  "nutrition",
  "content",
  "privacy",
] as const;

export type OnboardingStep = (typeof onboardingSteps)[number];
