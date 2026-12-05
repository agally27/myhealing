import { localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import type { Studio } from "../schemas";
import { weekSummary } from "../server/service";

/** "This week: 3 sessions · 24 minutes" for one studio. */
export async function WeekSummary({ studio }: { studio: Studio }) {
  const { user, profile } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const { sessions, minutes } = await weekSummary(
    supabase,
    user.id,
    studio,
    localDateKey(new Date(), profile.timezone),
  );
  return (
    <p className="text-sm text-muted-foreground" data-testid="week-summary">
      {sessions
        ? `Last 7 days: ${sessions} ${sessions === 1 ? "session" : "sessions"} · ${minutes} ${minutes === 1 ? "minute" : "minutes"}`
        : "Sessions of a minute or more are saved to your progress."}
    </p>
  );
}
