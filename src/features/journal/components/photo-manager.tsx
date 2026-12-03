"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removePhotoAction, uploadPhotoAction } from "../actions";
import { MAX_PHOTOS_PER_ENTRY } from "../entry-types";

const MAX_EDGE = 1600;

/**
 * Resize in the browser before upload. Re-encoding through a canvas also strips
 * EXIF metadata (including GPS location) from the photo.
 */
async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

export type Photo = { id: string; url: string | null };

export function PhotoManager({ entryId, photos }: { entryId: string; photos: Photo[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, startUpload] = useTransition();
  const [, startRemove] = useTransition();
  const full = photos.length >= MAX_PHOTOS_PER_ENTRY;

  function onFiles(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, MAX_PHOTOS_PER_ENTRY - photos.length);
    if (list.length === 0) return;
    startUpload(async () => {
      for (const file of list) {
        let blob: Blob;
        try {
          blob = await prepareImage(file);
        } catch {
          toast.error(`We couldn't read "${file.name}". Please choose a JPEG, PNG or WebP photo.`);
          continue;
        }
        const fd = new FormData();
        fd.set("entryId", entryId);
        fd.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
        const res = await uploadPhotoAction(fd);
        if (!res.ok) toast.error(res.error);
      }
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  return (
    <section aria-labelledby="photos-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="photos-title" className="text-xl">
          Photos
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={full || uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
          {uploading ? "Adding…" : "Add photos"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-label="Choose photos"
          data-testid="photo-input"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add up to {MAX_PHOTOS_PER_ENTRY} photos. They&apos;re stored privately and location data is removed.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-muted">
              {photo.url ? (
                // Signed, short-lived private URLs: served directly rather than via the image optimiser cache.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.url} alt={`Journal photo ${i + 1}`} className="size-full object-cover" />
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="absolute top-2 right-2 shadow-soft"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() =>
                  startRemove(async () => {
                    const fd = new FormData();
                    fd.set("mediaId", photo.id);
                    const res = await removePhotoAction(fd);
                    if (!res.ok) toast.error(res.error);
                  })
                }
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
