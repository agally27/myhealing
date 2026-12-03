import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/shared/logo";
import { OrganicBackdrop } from "@/components/shared/organic-backdrop";
import { Skeleton } from "@/components/ui/skeleton";
import { completeOnboardingAction } from "@/features/onboarding/actions";
import { OnboardingFlow } from "@/features/onboarding/components/onboarding-flow";
import { listGoals } from "@/features/goals/server/service";
import { goalTemplates } from "@/features/preferences/options";
import { getAiPermissions, getPreferences, grantedScopes } from "@/features/preferences/server/service";
import { routes } from "@/lib/routes";
import { getMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Welcome" };

export default function OnboardingPage() {
  return (
    <div className="relative isolate min-h-dvh">
      <OrganicBackdrop />
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 pt-6">
        <Logo href={routes.onboarding} />
        <form action={completeOnboardingAction}>
          <button type="submit" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
            Skip setup
          </button>
        </form>
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-10 pb-16">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-(--radius)" />}>
          <OnboardingContent />
        </Suspense>
      </main>
    </div>
  );
}

async function OnboardingContent() {
  const member = await getMember();
  if (!member) redirect(routes.signIn);
  if (member.profile.onboarding_completed_at) redirect(routes.home);

  const supabase = await createSupabaseServerClient();
  const [prefs, ai, goals] = await Promise.all([
    getPreferences(supabase, member.user.id),
    getAiPermissions(supabase, member.user.id),
    listGoals(supabase, member.user.id),
  ]);
  const goalTitles = new Set(goals.map((g) => g.title));

  return (
    <OnboardingFlow
      initial={{
        displayName: member.profile.display_name ?? "",
        timezone: member.profile.timezone,
        goals: goalTemplates.filter((t) => goalTitles.has(t.label)).map((t) => t.value),
        interests: prefs.interests,
        activityLevel: prefs.activity_level,
        preferredTime: prefs.preferred_time,
        dailyMinutes: prefs.daily_minutes ? String(prefs.daily_minutes) : null,
        yogaExperience: prefs.yoga_experience,
        meditationExperience: prefs.meditation_experience,
        preferredActivities: prefs.preferred_activities,
        dietaryPreferences: prefs.dietary_preferences,
        allergies: prefs.allergies,
        contentFormats: prefs.content_formats,
        scopes: grantedScopes(ai),
      }}
    />
  );
}
