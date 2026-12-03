/** Pure sleep summaries (unit-tested). Reflective, never diagnostic. */

export type SleepRow = { sleep_date: string; duration_minutes: number | null; quality: number; bed_time: string };

/** Minutes between bed and wake on a 24h clock (mirrors the database column). */
export function sleepDuration(bed: string, wake: string): number {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const diff = toMin(wake) - toMin(bed);
  return diff > 0 ? diff : diff + 24 * 60;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Average clock time, treating times after noon as the evening before. */
export function averageBedtime(times: string[]): string | null {
  if (times.length === 0) return null;
  const mins = times.map((t) => {
    const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    return m < 12 * 60 ? m + 24 * 60 : m;
  });
  const avg = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) % (24 * 60);
  return `${String(Math.floor(avg / 60)).padStart(2, "0")}:${String(avg % 60).padStart(2, "0")}`;
}

export type SleepSummary = {
  nights: number;
  averageMinutes: number | null;
  averageQuality: number | null;
  averageBedtime: string | null;
  /** Spread (max - min) of bedtimes in minutes, a gentle consistency signal. */
  bedtimeSpread: number | null;
  observations: string[];
};

/** NHS: most adults need 7 to 9 hours of sleep a night. */
export const ADULT_SLEEP_RANGE = { min: 7 * 60, max: 9 * 60 } as const;

export function summariseSleep(rows: SleepRow[]): SleepSummary {
  const durations = rows.map((r) => r.duration_minutes).filter((d): d is number => d != null);
  const nights = rows.length;
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const averageMinutes = avg(durations);
  const averageQuality = avg(rows.map((r) => r.quality));
  const bedMins = rows.map((r) => {
    const m = Number(r.bed_time.slice(0, 2)) * 60 + Number(r.bed_time.slice(3, 5));
    return m < 12 * 60 ? m + 24 * 60 : m;
  });
  const bedtimeSpread = bedMins.length >= 2 ? Math.max(...bedMins) - Math.min(...bedMins) : null;

  const observations: string[] = [];
  if (nights >= 3 && averageMinutes !== null) {
    if (averageMinutes < ADULT_SLEEP_RANGE.min)
      observations.push(
        `You've averaged ${formatDuration(averageMinutes)} a night. The NHS suggests most adults need 7 to 9 hours.`,
      );
    else if (averageMinutes <= ADULT_SLEEP_RANGE.max)
      observations.push(
        `You've averaged ${formatDuration(averageMinutes)} a night, within the 7 to 9 hours most adults need.`,
      );
  }
  if (nights >= 4 && bedtimeSpread !== null) {
    if (bedtimeSpread <= 60)
      observations.push("Your bedtimes have been fairly consistent. Regular routines can help sleep.");
    else if (bedtimeSpread >= 150)
      observations.push("Your bedtimes have varied quite a bit. A more regular wind-down time may help.");
  }
  if (nights >= 3 && durations.length === nights) {
    const rested = rows.filter((r) => r.quality >= 4);
    const restless = rows.filter((r) => r.quality <= 2);
    const avgRested = avg(rested.map((r) => r.duration_minutes!));
    const avgRestless = avg(restless.map((r) => r.duration_minutes!));
    if (rested.length >= 2 && restless.length >= 2 && avgRested !== null && avgRestless !== null) {
      if (avgRested - avgRestless >= 45)
        observations.push(
          `Nights you rated as good averaged ${formatDuration(avgRested)}, compared with ${formatDuration(avgRestless)} on poorer nights.`,
        );
    }
  }

  return {
    nights,
    averageMinutes,
    averageQuality,
    averageBedtime: averageBedtime(rows.map((r) => r.bed_time)),
    bedtimeSpread,
    observations,
  };
}
