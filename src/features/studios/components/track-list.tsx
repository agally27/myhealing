"use client";

import { Music } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import type { AudioTrack } from "../server/service";
import { formatClock } from "../timer";
import { useLogPractice } from "./use-log-practice";

/** Published recordings from the audio library, with honest empty state. */
export function TrackList({
  tracks,
  studio,
  emptyTitle,
}: {
  tracks: AudioTrack[];
  studio: "meditation" | "sleep" | "sound";
  emptyTitle: string;
}) {
  const log = useLogPractice();
  if (!tracks.length) {
    return (
      <EmptyState
        icon={Music}
        title={emptyTitle}
        description="Our team is preparing recordings. Until then, everything above works without them."
      />
    );
  }
  return (
    <ul className="space-y-3">
      {tracks.map((track) => (
        <li key={track.id} className="space-y-2 rounded-(--radius) border border-border p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">{track.title}</h3>
            <span className="text-sm text-muted-foreground">{formatClock(track.durationSeconds)}</span>
          </div>
          <p className="text-sm text-muted-foreground">{track.description}</p>
          {track.url ? (
            <audio
              controls
              preload="none"
              src={track.url}
              className="w-full"
              aria-label={track.title}
              onEnded={() => void log({ studio, practice: track.slug, completedSeconds: track.durationSeconds })}
            />
          ) : (
            <p className="text-sm text-destructive">This recording isn’t available right now.</p>
          )}
          {track.credit || track.licence ? (
            <p className="text-xs text-muted-foreground">{[track.credit, track.licence].filter(Boolean).join(" · ")}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
