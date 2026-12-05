"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

export type ClockStatus = "idle" | "running" | "paused" | "finished";

/**
 * A pausable session clock based on wall-clock time, so it stays accurate when
 * the tab is in the background (intervals are throttled there). Ticks every
 * 250 ms while running.
 */
export function useSessionClock(totalSeconds: number | null, onTick?: (elapsed: number) => void) {
  const [status, setStatus] = useState<ClockStatus>("idle");
  const notify = useEffectEvent((seconds: number) => onTick?.(seconds));
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const banked = useRef(0);

  const read = useCallback(
    () => banked.current + (status === "running" ? (performance.now() - startedAt.current) / 1000 : 0),
    [status],
  );

  useEffect(() => {
    if (status !== "running") return;
    const tick = () => {
      const now = banked.current + (performance.now() - startedAt.current) / 1000;
      if (totalSeconds != null && now >= totalSeconds) {
        banked.current = totalSeconds;
        setElapsed(totalSeconds);
        setStatus("finished");
      } else {
        setElapsed(now);
        notify(now);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [status, totalSeconds]);

  const start = useCallback(() => {
    banked.current = 0;
    startedAt.current = performance.now();
    setElapsed(0);
    setStatus("running");
  }, []);
  const pause = useCallback(() => {
    banked.current += (performance.now() - startedAt.current) / 1000;
    setElapsed(banked.current);
    setStatus("paused");
  }, []);
  const resume = useCallback(() => {
    startedAt.current = performance.now();
    setStatus("running");
  }, []);
  /** Stop early; returns the seconds practised. */
  const stop = useCallback(() => {
    const total = read();
    banked.current = total;
    setElapsed(total);
    setStatus("finished");
    return total;
  }, [read]);
  const reset = useCallback(() => {
    banked.current = 0;
    setElapsed(0);
    setStatus("idle");
  }, []);

  return { status, elapsed, start, pause, resume, stop, reset };
}

/** Keep the screen awake while `active` (where supported). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
        if (cancelled) await lock.release();
      } catch {
        /* denied or unsupported — not essential */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}

/** True when the member has asked the system to reduce motion. */
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}
