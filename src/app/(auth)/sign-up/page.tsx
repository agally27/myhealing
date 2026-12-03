import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignUpForm } from "@/features/auth/components/auth-forms";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <AuthCard
      title="Begin your journey"
      description="Create your private space. It takes less than a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href={routes.signIn} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
