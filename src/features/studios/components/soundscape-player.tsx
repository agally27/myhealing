"use client";

import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  type SoundscapeHandle,
  type SoundscapeKey,
  setMediaSession,
  soundscapes,
  startSoundscape,
} from "../audio/engine";
import { useSessionClock } from "../hooks";
import { formatClock, sleepTimerMinutes } from "../timer";
import { useLogPractice } from "./use-log-practice";

const NO_TIMER = "0";
const FADE_SECONDS = 20;

export function SoundscapePlayer({
  studio,
  defaultTimer = NO_TIMER,
}: {
  studio: "sound" | "sleep";
  defaultTimer?: string;
}) {
  const [key, setKey] = useState<SoundscapeKey>(soundscapes[0].key);
  const [volume, setVolume] = useState(0.6);
  const [timer, setTimer] = useState(defaultTimer);
  const timerSeconds = Number(timer) * 60 || null;
  const clock = useSessionClock(timerSeconds);
  const log = useLogPractice();
  const handle = useRef<SoundscapeHandle | null>(null);
  const playing = clock.status === "running";

  const finish = (fade: number) => {
    const current = handle.current;
    handle.current = null;
    if (current) void (fade ? current.fadeOut(fade) : Promise.resolve(current.stop()));
    setMediaSession("", null);
  };

  // Timer ran out: fade gently, then save.
  useEffect(() => {
    if (clock.status !== "finished") return;
    finish(FADE_SECONDS);
    void log({ studio, practice: key, plannedSeconds: timerSeconds ?? undefined, completedSeconds: clock.elapsed });
    clock.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock.status]);

  useEffect(() => () => handle.current?.stop(), []);

  const play = async (soundKey = key) => {
    handle.current?.stop();
    handle.current = await startSoundscape(soundKey, volume);
    if (clock.status !== "running") clock.start();
    setMediaSession(soundscapes.find((s) => s.key === soundKey)?.name ?? "Sounds", { pause: stop, stop });
  };
  const stop = () => {
    const seconds = clock.stop();
    finish(2);
    void log({ studio, practice: key, plannedSeconds: timerSeconds ?? undefined, completedSeconds: seconds });
    clock.reset();
  };

  return (
    <div className="space-y-5" data-testid={`soundscape-player-${studio}`}>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Choose a sound</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {soundscapes.map((s) => (
            <label
              key={s.key}
              className="flex cursor-pointer gap-3 rounded-(--radius) border border-border p-4 has-checked:border-primary has-checked:bg-accent/50"
            >
              <input
                type="radio"
                name={`soundscape-${studio}`}
                value={s.key}
                checked={s.key === key}
                onChange={() => {
                  setKey(s.key);
                  if (playing) void play(s.key);
                }}
                className="mt-1 accent-primary"
              />
              <span className="space-y-1">
                <span className="block font-semibold">{s.name}</span>
                <span className="block text-sm text-muted-foreground">{s.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <Label htmlFor={`volume-${studio}`}>Volume</Label>
          <Slider
            id={`volume-${studio}`}
            aria-label="Volume"
            min={0}
            max={1}
            step={0.05}
            value={[volume]}
            onValueChange={([v]) => {
              setVolume(v);
              handle.current?.setVolume(v);
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`timer-${studio}`}>Stop after</Label>
          <Select value={timer} onValueChange={setTimer} disabled={playing}>
            <SelectTrigger id={`timer-${studio}`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_TIMER}>Keep playing</SelectItem>
              {sleepTimerMinutes.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} minutes (fades out)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {playing ? (
          <Button variant="outline" onClick={stop}>
            <Square aria-hidden="true" /> Stop
          </Button>
        ) : (
          <Button onClick={() => void play()}>
            <Play aria-hidden="true" /> Play
          </Button>
        )}
        {playing ? (
          <p className="text-sm text-muted-foreground" aria-live="off">
            {timerSeconds
              ? `${formatClock(timerSeconds - clock.elapsed)} left`
              : `Playing · ${formatClock(clock.elapsed)}`}
          </p>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        These sounds are generated in your browser, so nothing is downloaded. Keep the volume low, especially with
        headphones.
      </p>
    </div>
  );
}
