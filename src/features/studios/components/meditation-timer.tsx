"use client";

import { Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type SoundscapeHandle, playBell, setMediaSession, soundscapes, startSoundscape } from "../audio/engine";
import { useSessionClock, useWakeLock } from "../hooks";
import { bellIntervals, bellTimes, bellsBetween, formatClock, meditationDurations, spokenDuration } from "../timer";
import { SessionControls } from "./session-controls";
import { useLogPractice } from "./use-log-practice";

const SILENCE = "silence";

export function MeditationTimer() {
  const [minutes, setMinutes] = useState<number>(10);
  const [interval, setIntervalSeconds] = useState<string>("0");
  const [background, setBackground] = useState<string>(SILENCE);
  const total = minutes * 60;
  const clock = useSessionClock(total);
  const log = useLogPractice();
  const sound = useRef<SoundscapeHandle | null>(null);
  const lastElapsed = useRef(0);
  const finished = useRef(false);
  const bells = bellTimes(total, Number(interval));
  useWakeLock(clock.status === "running");

  // Interval bells, fired once each as the clock passes them.
  useEffect(() => {
    if (clock.status !== "running") return;
    if (bellsBetween(bells, lastElapsed.current, clock.elapsed).length) void playBell(0.25);
    lastElapsed.current = clock.elapsed;
  }, [clock.elapsed, clock.status, bells]);

  useEffect(() => {
    if (clock.status !== "finished" || finished.current) return;
    finished.current = true;
    void playBell();
    void sound.current?.fadeOut(4);
    sound.current = null;
    setMediaSession("", null);
    void log({ studio: "meditation", practice: "timer", plannedSeconds: total, completedSeconds: clock.elapsed });
  }, [clock.status, clock.elapsed, log, total]);

  useEffect(() => () => sound.current?.stop(), []);

  const begin = async () => {
    finished.current = false;
    lastElapsed.current = 0;
    await playBell();
    if (background !== SILENCE)
      sound.current = await startSoundscape(background as (typeof soundscapes)[number]["key"], 0.35);
    clock.start();
    setMediaSession("Meditation", { pause: pause, play: resume, stop: clock.stop });
  };
  const pause = () => {
    sound.current?.setVolume(0);
    clock.pause();
  };
  const resume = () => {
    sound.current?.setVolume(0.35);
    clock.resume();
  };

  if (clock.status === "idle") {
    return (
      <div className="space-y-6">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">How long?</legend>
          <div className="flex flex-wrap gap-2">
            {meditationDurations.map((m) => (
              <label
                key={m}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-accent"
              >
                <input
                  type="radio"
                  name="duration"
                  checked={m === minutes}
                  onChange={() => setMinutes(m)}
                  className="accent-primary"
                />
                {m} min
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="bell-interval">Interval bells</Label>
            <Select value={interval} onValueChange={setIntervalSeconds}>
              <SelectTrigger id="bell-interval" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {bellIntervals.map((b) => (
                  <SelectItem key={b.value} value={String(b.value)}>
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="background-sound">Background</Label>
            <Select value={background} onValueChange={setBackground}>
              <SelectTrigger id="background-sound" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SILENCE}>Silence</SelectItem>
                {soundscapes.map((s) => (
                  <SelectItem key={s.key} value={s.key}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          A bell sounds at the start and the end. Sounds are made in your browser.
        </p>
        <Button size="lg" onClick={() => void begin()}>
          <Play aria-hidden="true" /> Begin
        </Button>
      </div>
    );
  }

  if (clock.status === "finished") {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="font-heading text-2xl">Take a moment before you move on.</p>
        <p className="text-muted-foreground">You sat for {spokenDuration(clock.elapsed)}.</p>
        <Button variant="outline" onClick={clock.reset}>
          <RotateCcw aria-hidden="true" /> Sit again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8" data-testid="meditation-session">
      <p className="text-sm text-muted-foreground">{clock.status === "paused" ? "Paused" : "Remaining"}</p>
      <p
        className="font-heading text-6xl tabular-nums"
        role="timer"
        aria-label={`${spokenDuration(total - clock.elapsed)} remaining`}
      >
        {formatClock(total - clock.elapsed)}
      </p>
      <SessionControls status={clock.status} onPause={pause} onResume={resume} onStop={clock.stop} />
    </div>
  );
}
