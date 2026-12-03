import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignInForm } from "@/features/auth/components/auth-forms";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to continue your journey."
      footer={
        <>
          New to myhealing?{" "}
          <Link href={routes.signUp} className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-(--radius)" />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const linkError = params.error === "link";
  return (
    <div className="space-y-5">
      {linkError ? (
        <FormMessage state={{ ok: false, error: "That link has expired or was already used. Please try again." }} />
      ) : null}
      <SignInForm next={next} />
    </div>
  );
}
