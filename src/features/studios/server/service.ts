import "server-only";
import { addDays } from "@/lib/dates";
import type { SupabaseServerClient } from "@/server/db/server";
import type { PracticeLog, Studio } from "../schemas";

const AUDIO_BUCKET = "studio-audio";
const SIGNED_URL_SECONDS = 60 * 60 * 3;

export async function recordPractice(supabase: SupabaseServerClient, userId: string, date: string, log: PracticeLog) {
  const { error } = await supabase.from("practice_sessions").insert({
    user_id: userId,
    studio: log.studio,
    practice: log.practice,
    planned_seconds: log.plannedSeconds ?? null,
    completed_seconds: log.completedSeconds,
    session_date: date,
  });
  if (error) throw new Error(`Failed to save practice: ${error.message}`);
}

/** Sessions and minutes in this studio over the last 7 days (including today). */
export async function weekSummary(supabase: SupabaseServerClient, userId: string, studio: Studio, today: string) {
  const { data, error } = await supabase
    .from("practice_sessions")
    .select("completed_seconds")
    .eq("user_id", userId)
    .eq("studio", studio)
    .gte("session_date", addDays(today, -6))
    .gte("completed_seconds", 60);
  if (error) throw new Error(`Failed to load practice: ${error.message}`);
  return {
    sessions: data.length,
    minutes: Math.round(data.reduce((sum, row) => sum + row.completed_seconds, 0) / 60),
  };
}

export type AudioTrack = {
  id: string;
  slug: string;
  title: string;
  description: string;
  durationSeconds: number;
  credit: string | null;
  licence: string | null;
  url: string | null;
};

/** Published tracks for a studio, each with a short-lived signed URL. */
export async function listAudioTracks(
  supabase: SupabaseServerClient,
  studios: ("meditation" | "sleep" | "sound" | "breathing")[],
): Promise<AudioTrack[]> {
  const { data, error } = await supabase
    .from("audio_tracks")
    .select("id, slug, title, description, duration_seconds, storage_path, credit, licence")
    .eq("status", "published")
    .in("studio", studios)
    .order("title");
  if (error) throw new Error(`Failed to load audio: ${error.message}`);
  if (!data.length) return [];
  const { data: signed, error: signError } = await supabase.storage.from(AUDIO_BUCKET).createSignedUrls(
    data.map((t) => t.storage_path),
    SIGNED_URL_SECONDS,
  );
  if (signError) throw new Error(`Failed to sign audio: ${signError.message}`);
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return data.map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    description: t.description,
    durationSeconds: t.duration_seconds,
    credit: t.credit,
    licence: t.licence,
    url: urls.get(t.storage_path) ?? null,
  }));
}

export async function listYogaActivities(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("activities")
    .select("id, slug, title, summary, duration_minutes, energy_required")
    .eq("status", "published")
    .eq("category", "yoga")
    .order("duration_minutes");
  if (error) throw new Error(`Failed to load yoga: ${error.message}`);
  return data;
}

export async function getYogaActivity(supabase: SupabaseServerClient, slug: string) {
  const { data, error } = await supabase
    .from("activities")
    .select("id, slug, title, summary, instructions, duration_minutes")
    .eq("status", "published")
    .eq("category", "yoga")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load yoga practice: ${error.message}`);
  return data;
}
