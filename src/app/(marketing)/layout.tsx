import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href={routes.signIn}>Sign in</Link>
          </Button>
          <Button asChild>
            <Link href={routes.signUp}>Get started</Link>
          </Button>
        </nav>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>myhealing supports everyday wellbeing and is not a substitute for professional medical care.</p>
          <nav aria-label="Legal" className="flex gap-5">
            <Link href={routes.legalDisclaimer} className="hover:text-foreground">
              Disclaimer
            </Link>
            <Link href={routes.legalPrivacy} className="hover:text-foreground">
              Privacy
            </Link>
            <Link href={routes.legalTerms} className="hover:text-foreground">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
