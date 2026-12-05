import { Mic } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

const ALLOWED = /^https:\/\/([a-z0-9-]+\.mzstatic\.com|i\.scdn\.co)\//;

/** Artwork goes through next/image, so members' browsers don't contact the podcast hosts. */
export function PodcastArtwork({
  src,
  size = 96,
  className,
}: {
  src: string | null;
  size?: number;
  className?: string;
}) {
  if (!src || !ALLOWED.test(src)) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground",
          className,
        )}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <Mic className="size-1/3" />
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className={cn("shrink-0 rounded-xl bg-muted object-cover", className)}
    />
  );
}
