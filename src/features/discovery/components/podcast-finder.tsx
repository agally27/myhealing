"use client";

import { ExternalLink, Plus, Search } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PodcastShow } from "@/server/integrations/podcast-types";
import type { ProviderResult } from "@/server/integrations/podcasts";
import { addPodcastAction, searchPodcastsAction } from "../actions";

const providerNames = { apple: "Apple Podcasts", spotify: "Spotify" } as const;

function AddShow({ show, added }: { show: PodcastShow; added: boolean }) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(added);
  const [note, setNote] = useState("");
  return (
    <li className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">{show.title}</p>
        <p className="text-sm text-muted-foreground">
          {[
            show.publisher,
            show.genre,
            show.episodeCount ? `${show.episodeCount} episodes` : null,
            show.explicit ? "Explicit" : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {show.description ? <p className="line-clamp-2 text-sm text-muted-foreground">{show.description}</p> : null}
        <a
          href={show.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          Check it on {providerNames[show.provider]} <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      {done ? (
        <p className="text-sm font-semibold text-muted-foreground">Added</p>
      ) : (
        <div className="flex w-full flex-col gap-2 sm:w-56">
          <Label htmlFor={`note-${show.provider}-${show.externalId}`} className="sr-only">
            Editor’s note for {show.title}
          </Label>
          <Input
            id={`note-${show.provider}-${show.externalId}`}
            placeholder="Why we recommend it (optional)"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button
            size="sm"
            disabled={pending}
            aria-label={`Add ${show.title}`}
            onClick={() =>
              startTransition(async () => {
                const fd = new FormData();
                fd.set("provider", show.provider);
                fd.set("externalId", show.externalId);
                fd.set("editorNote", note);
                const res = await addPodcastAction(fd);
                if (res.ok) {
                  setDone(true);
                  toast.success(res.message);
                } else toast.error(res.error);
              })
            }
          >
            <Plus aria-hidden="true" /> Add as draft
          </Button>
        </div>
      )}
    </li>
  );
}

function ProviderResults({
  provider,
  result,
  existing,
}: {
  provider: "apple" | "spotify";
  result: ProviderResult;
  existing: string[];
}) {
  return (
    <section aria-labelledby={`results-${provider}`} className="space-y-3">
      <h3 id={`results-${provider}`} className="font-heading text-lg">
        {providerNames[provider]}
      </h3>
      {result.status === "unconfigured" ? (
        <p className="text-sm text-muted-foreground">
          Spotify search isn’t set up yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to the server to use it.
        </p>
      ) : result.status === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          Search failed: {result.message}
        </p>
      ) : result.shows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No podcasts found.</p>
      ) : (
        <ul className="space-y-3">
          {result.shows.map((show) => (
            <AddShow
              key={show.externalId}
              show={show}
              added={existing.includes(`${show.provider}:${show.externalId}`)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function PodcastFinder() {
  const [state, action] = useActionState(searchPodcastsAction, null);
  return (
    <div className="space-y-6">
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="podcast-term">Search podcast directories</Label>
          <Input
            id="podcast-term"
            name="term"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. self-compassion"
          />
        </div>
        <SubmitButton pendingLabel="Searching…">
          <Search aria-hidden="true" /> Search
        </SubmitButton>
      </form>
      {state && !state.ok ? <FormMessage state={state} /> : null}
      {state?.ok && state.data ? (
        <div className="space-y-6">
          <ProviderResults provider="apple" result={state.data.apple} existing={state.data.existing} />
          <ProviderResults provider="spotify" result={state.data.spotify} existing={state.data.existing} />
        </div>
      ) : null}
    </div>
  );
}
