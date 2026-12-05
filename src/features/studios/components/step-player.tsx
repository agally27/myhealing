"use client";

import { ChevronLeft, ChevronRight, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { playBell } from "../audio/engine";
import { useSessionClock, useWakeLock } from "../hooks";
import type { Studio } from "../schemas";
import { formatClock, spokenDuration } from "../timer";
import { SessionControls } from "./session-controls";
import { useLogPractice } from "./use-log-practice";

export type Step = { title?: string; body: string; seconds?: number | null };

const holdOptions = [
  { value: "0", label: "I'll move on myself" },
  { value: "30", label: "30 seconds per step" },
  { value: "45", label: "45 seconds per step" },
  { value: "60", label: "1 minute per step" },
];

/**
 * Guides the member through steps one at a time. Steps advance on their own
 * when they have a duration (with a soft bell), or when the member is ready.
 */
export function StepPlayer({
  steps,
  studio,
  practice,
  startLabel = "Begin",
  allowHoldChoice = false,
  doneMessage = "Well done. Take a moment before you move on.",
}: {
  steps: Step[];
  studio: Studio;
  practice: string;
  startLabel?: string;
  allowHoldChoice?: boolean;
  doneMessage?: string;
}) {
  const [hold, setHold] = useState("0");
  const [index, setIndex] = useState(0);
  const [stepStartedAt, setStepStartedAt] = useState(0);
  const log = useLogPractice();

  const secondsFor = (i: number) => steps[i]?.seconds ?? (Number(hold) || null);

  // Timed steps advance on their own, with a soft bell.
  const clock = useSessionClock(null, (elapsed) => {
    const seconds = secondsFor(index);
    if (seconds && elapsed - stepStartedAt >= seconds) {
      void playBell(0.2);
      goTo(index + 1, elapsed);
    }
  });
  useWakeLock(clock.status === "running");

  const step = steps[index];
  const stepSeconds = secondsFor(index);
  const stepRemaining = stepSeconds ? stepSeconds - (clock.elapsed - stepStartedAt) : null;

  function goTo(next: number, at = clock.elapsed) {
    if (next >= steps.length) {
      const seconds = clock.stop();
      void log({ studio, practice, completedSeconds: seconds });
      return;
    }
    setStepStartedAt(at);
    setIndex(Math.max(0, next));
  }

  const begin = () => {
    setIndex(0);
    setStepStartedAt(0);
    if (steps[0]?.seconds || Number(hold)) void playBell(0.2); // also unlocks audio
    clock.start();
  };

  if (clock.status === "idle") {
    return (
      <div className="space-y-5">
        <ol className="space-y-2 text-sm">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {i + 1}
              </span>
              <span>
                {s.title ? <span className="font-semibold">{s.title}. </span> : null}
                {s.body}
                {s.seconds ? <span className="text-muted-foreground"> ({spokenDuration(s.seconds)})</span> : null}
              </span>
            </li>
          ))}
        </ol>
        {allowHoldChoice ? (
          <div className="max-w-xs space-y-2">
            <Label htmlFor={`hold-${practice}`}>Pace</Label>
            <Select value={hold} onValueChange={setHold}>
              <SelectTrigger id={`hold-${practice}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {holdOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <Button size="lg" onClick={begin}>
          <Play aria-hidden="true" /> {startLabel}
        </Button>
      </div>
    );
  }

  if (clock.status === "finished") {
    return (
      <div className="space-y-4 py-6 text-center">
        <p className="font-heading text-2xl">{doneMessage}</p>
        <p className="text-muted-foreground">{spokenDuration(clock.elapsed)}</p>
        <Button variant="outline" onClick={clock.reset}>
          <RotateCcw aria-hidden="true" /> Start again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="step-player">
      <p className="text-sm text-muted-foreground">
        Step {index + 1} of {steps.length} · {formatClock(clock.elapsed)}
      </p>
      <div aria-live="polite" className="min-h-32 space-y-2 rounded-(--radius) bg-muted p-5 sm:p-6">
        {step.title ? <h3 className="font-heading text-xl">{step.title}</h3> : null}
        <p className="text-lg leading-relaxed">{step.body}</p>
      </div>
      {stepRemaining != null ? (
        <p className="text-sm text-muted-foreground" aria-hidden="true">
          Next step in {Math.max(0, Math.ceil(stepRemaining))}s
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => goTo(index - 1)}
            disabled={index === 0 || clock.status !== "running"}
          >
            <ChevronLeft aria-hidden="true" /> Back
          </Button>
          <Button onClick={() => goTo(index + 1)} disabled={clock.status !== "running"}>
            {index === steps.length - 1 ? "Finish" : "Next"} <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <SessionControls
          status={clock.status}
          onPause={clock.pause}
          onResume={clock.resume}
          onStop={() => {
            const seconds = clock.stop();
            void log({ studio, practice, completedSeconds: seconds });
          }}
          stopLabel="End"
        />
      </div>
    </div>
  );
}
