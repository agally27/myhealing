/**
 * Breathing patterns and a pure phase engine: given a pattern and the seconds
 * elapsed, say which phase we're in and how full the guide should be. Pure so
 * the timing can be unit tested independently of animation frames.
 */
export type BreathPhaseKind = "in" | "hold" | "out" | "rest";
export type BreathPhase = { kind: BreathPhaseKind; seconds: number };

export type BreathingPattern = {
  key: string;
  name: string;
  summary: string;
  phases: BreathPhase[];
  caution?: string;
};

export const breathingPatterns = [
  {
    key: "box",
    name: "Box breathing",
    summary: "Equal counts of four: in, hold, out, hold. Simple and steadying.",
    phases: [
      { kind: "in", seconds: 4 },
      { kind: "hold", seconds: 4 },
      { kind: "out", seconds: 4 },
      { kind: "rest", seconds: 4 },
    ],
  },
  {
    key: "longer-exhale",
    name: "Longer out-breath",
    summary: "Breathe in for four and out for six. A gentle place to start.",
    phases: [
      { kind: "in", seconds: 4 },
      { kind: "out", seconds: 6 },
    ],
  },
  {
    key: "coherent",
    name: "Even breathing",
    summary: "Slow, even breaths of about five and a half seconds each way.",
    phases: [
      { kind: "in", seconds: 5.5 },
      { kind: "out", seconds: 5.5 },
    ],
  },
  {
    key: "4-7-8",
    name: "4-7-8 breathing",
    summary: "In for four, hold for seven, out for eight. Often used before sleep.",
    phases: [
      { kind: "in", seconds: 4 },
      { kind: "hold", seconds: 7 },
      { kind: "out", seconds: 8 },
    ],
    caution: "The long hold can make some people lightheaded. If you feel dizzy, stop and breathe normally.",
  },
] as const satisfies readonly BreathingPattern[];

export type BreathingPatternKey = (typeof breathingPatterns)[number]["key"];

export const phaseLabels: Record<BreathPhaseKind, string> = {
  in: "Breathe in",
  hold: "Hold",
  out: "Breathe out",
  rest: "Hold",
};

export function getPattern(key: string | null | undefined): BreathingPattern {
  return breathingPatterns.find((p) => p.key === key) ?? breathingPatterns[0];
}

export function cycleSeconds(pattern: BreathingPattern) {
  return pattern.phases.reduce((sum, p) => sum + p.seconds, 0);
}

/** Whole cycles that fit (at least one) in the chosen number of minutes. */
export function cyclesForMinutes(pattern: BreathingPattern, minutes: number) {
  return Math.max(1, Math.round((minutes * 60) / cycleSeconds(pattern)));
}

export type BreathState = {
  cycle: number;
  phaseIndex: number;
  phase: BreathPhase;
  phaseRemaining: number;
  /** How full the guide is, 0 (empty) to 1 (full). */
  fullness: number;
  finished: boolean;
};

export function breathState(pattern: BreathingPattern, elapsedSeconds: number, totalCycles: number): BreathState {
  const cycleLength = cycleSeconds(pattern);
  const total = cycleLength * totalCycles;
  if (elapsedSeconds >= total) {
    const last = pattern.phases.length - 1;
    return {
      cycle: totalCycles - 1,
      phaseIndex: last,
      phase: pattern.phases[last],
      phaseRemaining: 0,
      fullness: 0,
      finished: true,
    };
  }
  const t = Math.max(0, elapsedSeconds);
  const cycle = Math.floor(t / cycleLength);
  let within = t - cycle * cycleLength;
  let phaseIndex = 0;
  while (within >= pattern.phases[phaseIndex].seconds && phaseIndex < pattern.phases.length - 1) {
    within -= pattern.phases[phaseIndex].seconds;
    phaseIndex += 1;
  }
  const phase = pattern.phases[phaseIndex];
  const progress = Math.min(1, within / phase.seconds);
  const fullness = phase.kind === "in" ? progress : phase.kind === "hold" ? 1 : phase.kind === "out" ? 1 - progress : 0;
  return { cycle, phaseIndex, phase, phaseRemaining: phase.seconds - within, fullness, finished: false };
}
