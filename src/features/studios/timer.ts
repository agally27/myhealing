/** Pure helpers for timed sessions. */

export const meditationDurations = [5, 10, 15, 20, 30] as const;
export const bellIntervals = [
  { value: 0, label: "No interval bells" },
  { value: 60, label: "Every minute" },
  { value: 120, label: "Every 2 minutes" },
  { value: 300, label: "Every 5 minutes" },
  { value: 600, label: "Every 10 minutes" },
] as const;
export const sleepTimerMinutes = [15, 30, 45, 60, 90] as const;

/** Sessions shorter than this aren't saved: a minute is the smallest practice. */
export const MIN_LOGGED_SECONDS = 60;

/** Interval bell times strictly inside the session (start and end bells are separate). */
export function bellTimes(totalSeconds: number, intervalSeconds: number): number[] {
  if (intervalSeconds <= 0) return [];
  const times: number[] = [];
  for (let t = intervalSeconds; t < totalSeconds; t += intervalSeconds) times.push(t);
  return times;
}

/** Bells whose time fell in (from, to] — fired once each as the clock advances. */
export function bellsBetween(times: number[], fromSeconds: number, toSeconds: number) {
  return times.filter((t) => t > fromSeconds && t <= toSeconds);
}

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  return `${h ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

/** Spoken form for screen readers, e.g. "4 minutes 5 seconds". */
export function spokenDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  const parts = [m && `${m} minute${m === 1 ? "" : "s"}`, sec && `${sec} second${sec === 1 ? "" : "s"}`].filter(
    Boolean,
  );
  return parts.join(" ") || "0 seconds";
}

/** Split activity instructions into steps (one per line, list numbering removed). */
export function instructionSteps(instructions: string): string[] {
  return instructions
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
    .filter(Boolean);
}
