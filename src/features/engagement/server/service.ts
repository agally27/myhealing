import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { ChallengeTheme } from "../options";
import type { DetoxLog, NatureLog } from "../schemas";

export class ChallengeRuleError extends Error {}

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------
export type ChallengeSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  theme: ChallengeTheme;
  duration_days: number;
};

export type ChallengeDay = {
  day_number: number;
  title: string;
  prompt: string;
  activity: { slug: string; title: string; status: string } | null;
};

export type Enrolment = {
  id: string;
  challenge_id: string;
  started_on: string;
  status: "active" | "completed" | "left";
  completed_at: string | null;
  created_at: string;
  checkins: { day_number: number; done_on: string; note: string | null }[];
};

/** Published challenges only (editors can read drafts, but members' pages never show them). */
export async function listChallenges(supabase: SupabaseServerClient): Promise<ChallengeSummary[]> {
  const { data, error } = await supabase
    .from("challenges")
    .select("id, slug, title, summary, theme, duration_days")
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data as ChallengeSummary[];
}

export async function getChallenge(supabase: SupabaseServerClient, slug: string) {
  const { data, error } = await supabase
    .from("challenges")
    .select(
      "id, slug, title, summary, description, theme, duration_days, days:challenge_days(day_number, title, prompt, activity:activities(slug, title, status))",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const days = [...(data.days as ChallengeDay[])].sort((a, b) => a.day_number - b.day_number);
  // Only link to activities members can open.
  for (const d of days) if (d.activity && d.activity.status !== "published") d.activity = null;
  return { ...(data as Omit<typeof data, "days">), theme: data.theme as ChallengeTheme, days };
}

const ENROLMENT =
  "id, challenge_id, started_on, status, completed_at, created_at, checkins:challenge_checkins(day_number, done_on, note)";

/** The member's runs, newest first. */
export async function listEnrolments(supabase: SupabaseServerClient, userId: string, challengeId?: string) {
  let query = supabase
    .from("challenge_enrolments")
    .select(ENROLMENT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (challengeId) query = query.eq("challenge_id", challengeId);
  const { data, error } = await query;
  if (error) throw error;
  return data as Enrolment[];
}

/** The run to show for a challenge: the active one, else the most recent. */
export function currentEnrolment(enrolments: Enrolment[]) {
  return enrolments.find((e) => e.status === "active") ?? enrolments[0] ?? null;
}

export async function joinChallenge(
  supabase: SupabaseServerClient,
  userId: string,
  challengeId: string,
  today: string,
) {
  const existing = currentEnrolment(await listEnrolments(supabase, userId, challengeId));
  if (existing?.status === "active") return existing.id;
  if (existing?.status === "left") {
    // Rejoining picks up where they left off.
    const { error } = await supabase
      .from("challenge_enrolments")
      .update({ status: "active" })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await supabase
    .from("challenge_enrolments")
    .insert({ user_id: userId, challenge_id: challengeId, started_on: today })
    .select("id")
    .single();
  if (error) {
    if (error.code === "42501") throw new ChallengeRuleError("This challenge isn’t available.");
    throw error;
  }
  return data.id;
}

export async function leaveChallenge(supabase: SupabaseServerClient, userId: string, enrolmentId: string) {
  const { data, error } = await supabase
    .from("challenge_enrolments")
    .update({ status: "left" })
    .eq("id", enrolmentId)
    .eq("user_id", userId)
    .eq("status", "active")
    .select("id");
  if (error) throw error;
  if (!data.length) throw new ChallengeRuleError("That challenge isn’t active.");
}

export async function checkIn(
  supabase: SupabaseServerClient,
  userId: string,
  input: { enrolmentId: string; day: number; note: string | null },
  today: string,
) {
  const { error } = await supabase.from("challenge_checkins").insert({
    enrolment_id: input.enrolmentId,
    user_id: userId,
    day_number: input.day,
    done_on: today,
    note: input.note,
  });
  if (!error) return;
  if (error.code === "23505") return; // already done
  if (error.code === "23514") throw new ChallengeRuleError(error.message);
  if (error.code === "23503" || error.code === "42501") throw new ChallengeRuleError("That challenge isn’t yours.");
  throw error;
}

export async function undoCheckIn(supabase: SupabaseServerClient, userId: string, enrolmentId: string, day: number) {
  const { error } = await supabase
    .from("challenge_checkins")
    .delete()
    .eq("enrolment_id", enrolmentId)
    .eq("user_id", userId)
    .eq("day_number", day);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Nature and digital detox logs
// ---------------------------------------------------------------------------
export type NatureEntry = {
  id: string;
  occurred_on: string;
  minutes: number;
  setting: string;
  activity: string;
  noticed: string | null;
  feeling: string | null;
};

export type DetoxEntry = {
  id: string;
  occurred_on: string;
  minutes: number;
  kind: string;
  intention: string | null;
  reflection: string | null;
  felt: string | null;
};

export async function listNature(supabase: SupabaseServerClient, userId: string, since: string) {
  const { data, error } = await supabase
    .from("nature_sessions")
    .select("id, occurred_on, minutes, setting, activity, noticed, feeling")
    .eq("user_id", userId)
    .gte("occurred_on", since)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as NatureEntry[];
}

export async function addNature(supabase: SupabaseServerClient, userId: string, log: NatureLog) {
  const { error } = await supabase.from("nature_sessions").insert({
    user_id: userId,
    occurred_on: log.occurredOn,
    minutes: log.minutes,
    setting: log.setting,
    activity: log.activity,
    noticed: log.noticed,
    feeling: log.feeling,
  });
  if (error) throw error;
}

export async function listDetox(supabase: SupabaseServerClient, userId: string, since: string) {
  const { data, error } = await supabase
    .from("detox_sessions")
    .select("id, occurred_on, minutes, kind, intention, reflection, felt")
    .eq("user_id", userId)
    .gte("occurred_on", since)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as DetoxEntry[];
}

export async function addDetox(supabase: SupabaseServerClient, userId: string, log: DetoxLog) {
  const { error } = await supabase.from("detox_sessions").insert({
    user_id: userId,
    occurred_on: log.occurredOn,
    minutes: log.minutes,
    kind: log.kind,
    intention: log.intention,
    reflection: log.reflection,
    felt: log.felt,
  });
  if (error) throw error;
}

export async function deleteLog(
  supabase: SupabaseServerClient,
  userId: string,
  table: "nature_sessions" | "detox_sessions",
  id: string,
) {
  const { error } = await supabase.from(table).delete().eq("id", id).eq("user_id", userId);
  if (error) throw error;
}
