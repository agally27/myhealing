import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteAccount } from "@/features/account/components/delete-account";
import { AiPermissionsForm } from "@/features/profile/components/profile-forms";
import { getAiPermissions, grantedScopes } from "@/features/preferences/server/service";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Privacy & AI" };

export default function PrivacyPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Privacy & AI"
        description="Your wellbeing data is yours. You decide what's used, and you can take it with you or delete it at any time."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Privacy />
      </Suspense>
    </div>
  );
}

async function Privacy() {
  const { user } = await requireMember();
  const ai = await getAiPermissions(await createSupabaseServerClient(), user.id);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>AI companion permissions</CardTitle>
          <CardDescription>
            Your companion only sees what you switch on here — and only the parts relevant to your question. Nothing is
            shared by default.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AiPermissionsForm granted={grantedScopes(ai)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Download your data</CardTitle>
          <CardDescription>A complete copy of everything we hold about you, as a JSON file.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="secondary">
            <a href="/api/account/export" download>
              <Download /> Download my data
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle>Delete account</CardTitle>
          <CardDescription>
            Permanently remove your account and all of your data. Read more in our{" "}
            <Link href={routes.legalPrivacy} className="font-semibold text-primary hover:underline">
              privacy notice
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccount />
        </CardContent>
      </Card>
    </div>
  );
}
