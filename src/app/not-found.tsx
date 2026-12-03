import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-5 text-center">
      <Logo />
      <h1 className="text-4xl">This path doesn&apos;t lead anywhere</h1>
      <p className="max-w-sm text-muted-foreground">
        The page you&apos;re looking for may have moved. Let&apos;s get you back.
      </p>
      <Button asChild>
        <Link href="/">Return home</Link>
      </Button>
    </main>
  );
}
