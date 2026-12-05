import type { Step } from "./components/step-player";

/** A short, general wind-down routine (sleep-hygiene basics, not treatment). */
export const windDownSteps: Step[] = [
  {
    title: "Get comfortable",
    body: "Dim the lights and put your phone on Do Not Disturb. Lie down, or sit somewhere you can let go.",
    seconds: 60,
  },
  {
    title: "Slow your breath",
    body: "Breathe in gently through your nose for a count of four, and out slowly for six. Let each out-breath be a little longer.",
    seconds: 120,
  },
  {
    title: "Soften your body",
    body: "Starting at your feet, notice each part of your body and let it soften: feet, legs, hips, belly, chest, hands, arms, shoulders, jaw and face.",
    seconds: 180,
  },
  {
    title: "Let thoughts pass",
    body: "If thoughts come, notice them without following them, then come back to the feeling of your breath.",
    seconds: 120,
  },
  {
    title: "Rest",
    body: "That's the wind-down done. If you like, play a soft sound below and let yourself drift off.",
    seconds: null,
  },
];
