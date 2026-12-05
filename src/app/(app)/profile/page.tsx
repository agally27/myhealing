import { ChevronRight, FileText, LogOut, PenSquare, Scale, ShieldCheck, Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { SupportResources } from "@/components/shared/support-resources";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { signOutAction } from "@/features/auth/actions";
import { profileNav } from "@/features/profile/nav";
import { routes } from "@/lib/routes";
import { hasRole, requireMember } from "@/server/auth/session";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileOverview />
    </Suspense>
  );
}

const legalLinks = [
  { href: routes.legalDisclaimer, label: "Wellbeing disclaimer", icon: Stethoscope },
  { href: routes.legalPrivacy, label: "Privacy notice", icon: ShieldCheck },
  { href: routes.legalTerms, label: "Terms of use", icon: Scale },
];

async function ProfileOverview() {
  const { user, profile } = await requireMember();
  const isStaff = await hasRole("editor");
  const memberSince = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(
    new Date(profile.created_at),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Profile"
        title={profile.display_name ?? "Your profile"}
        description={`${user.email ?? ""} · Member since ${memberSince}`}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {profileNav.slice(1).map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between py-3 text-sm font-semibold hover:text-primary"
                  >
                    {item.label}
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              You&apos;re on the <span className="font-semibold text-foreground">free</span> plan.
            </p>
            <p>Membership options will be available here soon.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Legal</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {legalLinks.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="flex items-center gap-3 py-3 text-sm font-semibold hover:text-primary">
                    <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4" aria-hidden="true" /> Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SupportResources
              intro="If you ever need to talk to someone right away:"
              className="bg-transparent p-0 sm:p-0"
            />
          </CardContent>
        </Card>
      </div>

      {isStaff ? (
        <Link
          href={routes.admin}
          className="flex items-center gap-3 rounded-(--radius) border border-border bg-card p-4 font-semibold hover:bg-muted"
        >
          <PenSquare className="size-5 text-primary" aria-hidden="true" />
          Editor tools
          <ChevronRight className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
        </Link>
      ) : null}

      <form action={signOutAction}>
        <Button type="submit" variant="outline">
          <LogOut /> Sign out
        </Button>
      </form>
    </div>
  );
}
