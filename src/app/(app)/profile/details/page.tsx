import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { DetailsForm } from "@/features/profile/components/profile-forms";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";

export const metadata: Metadata = { title: "Your details" };

export default function DetailsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Your details" description="How we greet you, and when your day begins." />
      <Suspense fallback={<PageSkeleton />}>
        <Details />
      </Suspense>
    </div>
  );
}

async function Details() {
  const { user, profile } = await requireMember();
  const timezones = Intl.supportedValuesOf("timeZone");
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardContent>
          <DetailsForm displayName={profile.display_name ?? ""} timezone={profile.timezone} timezones={timezones} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 text-sm">
          <p className="font-semibold">Sign-in</p>
          <p className="text-muted-foreground">{user.email}</p>
          <Link href={routes.forgotPassword} className="font-semibold text-primary hover:underline">
            Change password
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
