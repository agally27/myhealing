"use client";

import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ClockStatus } from "../hooks";

export function SessionControls({
  status,
  onPause,
  onResume,
  onStop,
  stopLabel = "End session",
}: {
  status: ClockStatus;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  stopLabel?: string;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {status === "running" ? (
        <Button variant="outline" onClick={onPause}>
          <Pause aria-hidden="true" /> Pause
        </Button>
      ) : (
        <Button variant="outline" onClick={onResume}>
          <Play aria-hidden="true" /> Resume
        </Button>
      )}
      <Button variant="ghost" onClick={onStop}>
        <Square aria-hidden="true" /> {stopLabel}
      </Button>
    </div>
  );
}
