"use client";

import { Download, Share2 } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  cardFormatLabels,
  cardFormats,
  cardThemeLabels,
  cardThemes,
  type CardFormat,
  type CardTheme,
} from "../options";

export function affirmationCardUrl(source: "editorial" | "own", id: string, theme: CardTheme, format: CardFormat) {
  return `/api/affirmations/card?${new URLSearchParams({ source, id, theme, format })}`;
}

// Whether this browser can share files (most phones). Read without an effect.
const noop = () => () => {};
function useCanShareFiles() {
  return useSyncExternalStore(
    noop,
    () =>
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [new File([""], "card.png", { type: "image/png" })] }),
    () => false,
  );
}

function ChipGroup<T extends string>({
  legend,
  name,
  options,
  labels,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className={cn(
              "cursor-pointer rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
              value === option && "border-primary bg-accent text-accent-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ShareCardDialog({ source, id, text }: { source: "editorial" | "own"; id: string; text: string }) {
  const [theme, setTheme] = useState<CardTheme>("sand");
  const [format, setFormat] = useState<CardFormat>("square");
  const [pending, startTransition] = useTransition();
  const canShare = useCanShareFiles();
  const url = affirmationCardUrl(source, id, theme, format);

  async function loadFile() {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Card failed: ${res.status}`);
    return new File([await res.blob()], `myhealing-affirmation-${format}.png`, { type: "image/png" });
  }

  function download() {
    startTransition(async () => {
      try {
        const file = await loadFile();
        const href = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = href;
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(href);
      } catch {
        toast.error("The card couldn’t be made. Please try again.");
      }
    });
  }

  function share() {
    startTransition(async () => {
      try {
        await navigator.share({ files: [await loadFile()] });
      } catch (err) {
        if ((err as Error).name !== "AbortError") toast.error("Sharing didn’t work. Try downloading instead.");
      }
    });
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Share2 aria-hidden="true" /> Card
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Make a card</DialogTitle>
          <DialogDescription>Save it as an image, or share it from your phone.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <ChipGroup
            legend="Colour"
            name="card-theme"
            options={cardThemes}
            labels={cardThemeLabels}
            value={theme}
            onChange={setTheme}
          />
          <ChipGroup
            legend="Shape"
            name="card-format"
            options={cardFormats}
            labels={cardFormatLabels}
            value={format}
            onChange={setFormat}
          />
          {/* The card is a PNG made on our server; plain img keeps it exactly as it will be shared. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={url}
            src={url}
            alt={`Card preview: ${text}`}
            className={cn(
              "mx-auto rounded-xl border border-border bg-muted",
              format === "square"
                ? "aspect-square w-full max-w-[14rem] sm:max-w-xs"
                : "aspect-[9/16] w-full max-w-[9rem] sm:max-w-[12rem]",
            )}
          />
        </div>
        <DialogFooter className="gap-2">
          {canShare ? (
            <Button onClick={share} disabled={pending}>
              <Share2 aria-hidden="true" /> Share
            </Button>
          ) : null}
          <Button variant={canShare ? "secondary" : "default"} onClick={download} disabled={pending}>
            <Download aria-hidden="true" /> Download image
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
