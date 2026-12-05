"use client";

import { Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { playCue } from "../audio/engine";
import {
  type BreathingPattern,
  breathState,
  breathingPatterns,
  cycleSeconds,
  cyclesForMinutes,
  phaseLabels,
} from "../breathing";
import { usePrefersReducedMotion, useSessionClock, useWakeLock } from "../hooks";
import { formatClock } from "../timer";
import { SessionControls } from "./session-controls";
import { useLogPractice } from "./use-log-practice";

const minuteOptions = [1, 2, 3, 5, 10] as const;

export function BreathingStudio() {
  const [patternKey, setPatternKey] = useState<string>(breathingPatterns[0].key);
  const [minutes, setMinutes] = useState<number>(3);
  const [cues, setCues] = useState(false);
  const pattern: BreathingPattern = breathingPatterns.find((p) => p.key === patternKey) ?? breathingPatterns[0];
  const cycles = cyclesForMinutes(pattern, minutes);
  const total = cycles * cycleSeconds(pattern);
  const clock = useSessionClock(total);
  const log = useLogPractice();
  const active = clock.status === "running" || clock.status === "paused";
  useWakeLock(clock.status === "running");

  const state = breathState(pattern, clock.elapsed, cycles);
  const lastPhase = useRef<string>("");
  const logged = useRef(false);

  // Gentle audio cue on each phase change (optional).
  useEffect(() => {
    if (clock.status !== "running") return;
    const id = `${state.cycle}-${state.phaseIndex}`;
    if (id !== lastPhase.current) {
      lastPhase.current = id;
      if (cues) void playCue(state.phase.kind);
    }
  }, [clock.status, state.cycle, state.phaseIndex, state.phase.kind, cues]);

  useEffect(() => {
    if (clock.status === "finished" && !logged.current) {
      logged.current = true;
      void log({
        studio: "breathing",
        practice: pattern.key,
        plannedSeconds: Math.round(total),
        completedSeconds: clock.elapsed,
      });
    }
  }, [clock.status, clock.elapsed, log, pattern.key, total]);

  const start = () => {
    logged.current = false;
    lastPhase.current = "";
    if (cues) void playCue("in"); // unlock audio on this click
    clock.start();
  };

  if (clock.status === "idle") {
    return (
      <div className="space-y-6">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Choose a pattern</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {breathingPatterns.map((p) => (
              <label
                key={p.key}
                className="flex cursor-pointer gap-3 rounded-(--radius) border border-border p-4 has-checked:border-primary has-checked:bg-accent/50"
              >
                <input
                  type="radio"
                  name="pattern"
                  value={p.key}
                  checked={p.key === patternKey}
                  onChange={() => setPatternKey(p.key)}
                  className="mt-1 accent-primary"
                />
                <span className="space-y-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block text-sm text-muted-foreground">{p.summary}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">How long?</legend>
          <div className="flex flex-wrap gap-2">
            {minuteOptions.map((m) => (
              <label
                key={m}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-accent"
              >
                <input
                  type="radio"
                  name="minutes"
                  checked={m === minutes}
                  onChange={() => setMinutes(m)}
                  className="accent-primary"
                />
                {m} min
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-3">
          <Switch id="breath-cues" checked={cues} onCheckedChange={setCues} />
          <Label htmlFor="breath-cues">Soft sound at each change</Label>
        </div>
        {pattern.caution ? <p className="rounded-xl bg-muted px-4 py-3 text-sm">{pattern.caution}</p> : null}
        <Button size="lg" onClick={start}>
          <Play aria-hidden="true" /> Begin
        </Button>
      </div>
    );
  }

  if (clock.status === "finished") {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="font-heading text-2xl">Well done.</p>
        <p className="text-muted-foreground">
          {Math.round(clock.elapsed / 60) >= 1
            ? `You breathed with ${pattern.name.toLowerCase()} for ${formatClock(clock.elapsed)}.`
            : "Even a few breaths count. Sessions over a minute are saved to your progress."}
        </p>
        <Button variant="outline" onClick={clock.reset}>
          <RotateCcw aria-hidden="true" /> Another round
        </Button>
      </div>
    );
  }

  return (
    <BreathingGuide
      label={phaseLabels[state.phase.kind]}
      fullness={state.fullness}
      phaseSeconds={state.phase.seconds}
      phaseRemaining={state.phaseRemaining}
      cycle={state.cycle + 1}
      cycles={cycles}
      remaining={total - clock.elapsed}
      paused={clock.status === "paused"}
      controls={
        active ? (
          <SessionControls status={clock.status} onPause={clock.pause} onResume={clock.resume} onStop={clock.stop} />
        ) : null
      }
    />
  );
}

function BreathingGuide({
  label,
  fullness,
  phaseRemaining,
  cycle,
  cycles,
  remaining,
  paused,
  controls,
}: {
  label: string;
  fullness: number;
  phaseSeconds: number;
  phaseRemaining: number;
  cycle: number;
  cycles: number;
  remaining: number;
  paused: boolean;
  controls: React.ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const scale = 0.45 + fullness * 0.55;
  return (
    <div className="flex flex-col items-center gap-6 py-4" data-testid="breathing-guide">
      {/* Phase changes are announced once each, not every tick. */}
      <p aria-live="assertive" className="sr-only">
        {paused ? "Paused" : label}
      </p>
      {reduced ? (
        <div className="w-full max-w-sm space-y-3 text-center">
          <p className="font-heading text-3xl" aria-hidden="true">
            {paused ? "Paused" : label}
          </p>
          <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(fullness * 100)}%` }} />
          </div>
        </div>
      ) : (
        <div className="relative flex size-64 items-center justify-center sm:size-72" aria-hidden="true">
          <div className="absolute inset-0 rounded-full border border-primary/20" />
          <div
            className={cn("absolute inset-0 rounded-full bg-primary/15 transition-transform duration-200 ease-linear")}
            style={{ transform: `scale(${scale})` }}
          />
          <div
            className="absolute inset-0 rounded-full bg-primary/25 transition-transform duration-200 ease-linear"
            style={{ transform: `scale(${scale * 0.7})` }}
          />
          <p className="relative font-heading text-2xl">{paused ? "Paused" : label}</p>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        <span aria-hidden="true">{Math.ceil(phaseRemaining)} · </span>
        Breath {cycle} of {cycles} · {formatClock(remaining)} left
      </p>
      {controls}
    </div>
  );
}
