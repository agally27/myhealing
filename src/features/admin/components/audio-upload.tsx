"use client";

import { FileAudio, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { createAudioUploadAction } from "../actions";

// Browsers report some formats under older names.
const mimeAliases: Record<string, string> = {
  "audio/mp3": "audio/mpeg",
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
};

function readDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      if (Number.isFinite(audio.duration) && audio.duration > 0) resolve(Math.round(audio.duration));
      else reject(new Error("no duration"));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    audio.src = url;
  });
}

const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Initial = { storage_path: string; mime_type: string; duration_seconds: number | null };

/**
 * Uploads straight from the browser to the private studio-audio bucket using
 * a one-time signed URL from the server (only editors can get one). The file
 * never passes through our server.
 */
export function AudioUpload({ initial, errors }: { initial: Initial; errors?: string[] }) {
  const id = useId();
  const [file, setFile] = useState<Initial>(initial);
  const [status, setStatus] = useState<{ busy: boolean; message: string | null; error: boolean }>({
    busy: false,
    message: null,
    error: false,
  });

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    const form = event.target.form;
    const studio = (form?.elements.namedItem("studio") as HTMLSelectElement | null)?.value ?? "";
    const mimeType = mimeAliases[chosen.type] ?? chosen.type;
    setStatus({ busy: true, message: "Checking the file…", error: false });
    try {
      const duration = await readDuration(chosen).catch(() => {
        throw new Error("This file couldn’t be read as audio in your browser.");
      });
      const fd = new FormData();
      fd.set("studio", studio);
      fd.set("mimeType", mimeType);
      fd.set("size", String(chosen.size));
      fd.set("name", chosen.name);
      const ticket = await createAudioUploadAction(fd);
      if (!ticket.ok) throw new Error(ticket.error);
      setStatus({ busy: true, message: "Uploading…", error: false });
      const { error } = await createSupabaseBrowserClient()
        .storage.from("studio-audio")
        .uploadToSignedUrl(ticket.data!.path, ticket.data!.token, chosen, { contentType: mimeType });
      if (error) throw new Error("The upload failed. Please try again.");
      setFile({ storage_path: ticket.data!.path, mime_type: mimeType, duration_seconds: duration });
      setStatus({ busy: false, message: "Uploaded. Save to keep it.", error: false });
    } catch (err) {
      setStatus({ busy: false, message: err instanceof Error ? err.message : "Upload failed.", error: true });
      event.target.value = "";
    }
  }

  return (
    <div className="space-y-2 rounded-(--radius) border border-border bg-muted/40 p-4">
      <input type="hidden" name="storage_path" value={file.storage_path} />
      <input type="hidden" name="mime_type" value={file.mime_type} />
      <input type="hidden" name="duration_seconds" value={file.duration_seconds ?? ""} />
      <Label htmlFor={id}>Audio file</Label>
      {file.storage_path ? (
        <p className="flex items-center gap-2 text-sm" data-testid="audio-file">
          <FileAudio className="size-4" aria-hidden="true" />
          {file.storage_path}
          {file.duration_seconds ? ` · ${formatDuration(file.duration_seconds)}` : ""}
        </p>
      ) : null}
      <input
        id={id}
        type="file"
        accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/webm,audio/wav,.mp3,.m4a,.aac,.ogg,.webm,.wav"
        onChange={onChange}
        disabled={status.busy}
        className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground"
      />
      <p className="text-xs text-muted-foreground">
        Choose the studio first. MP3, M4A, AAC, OGG, WebM or WAV, up to 100 MB. Files are private: members can only play
        recordings that are published.
      </p>
      {status.message ? (
        <p
          role={status.error ? "alert" : "status"}
          className={status.error ? "text-sm text-destructive" : "flex items-center gap-2 text-sm"}
        >
          {status.busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {status.message}
        </p>
      ) : null}
      {errors?.length && !file.storage_path ? <p className="text-sm text-destructive">{errors[0]}</p> : null}
    </div>
  );
}
