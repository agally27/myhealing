import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PreferencesForm } from "@/features/profile/components/profile-forms";
import { getPreferences } from "@/features/preferences/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Preferences" };

export default function PreferencesPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Preferences" description="These shape the practices, recipes and reading we suggest." />
      <Suspense fallback={<PageSkeleton />}>
        <Preferences />
      </Suspense>
    </div>
  );
}

async function Preferences() {
  const { user } = await requireMember();
  const prefs = await getPreferences(await createSupabaseServerClient(), user.id);
  return <PreferencesForm prefs={prefs} />;
}
