import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="64" height="64" rx="18" className="fill-primary" />
      <path d="M32 50c0-14 6-24 18-30-2 14-8 24-18 30Z" className="fill-eucalyptus dark:fill-forest" />
      <path d="M32 50c0-12-5-21-16-26 1 12 7 21 16 26Z" className="fill-sage dark:fill-ivory/70" />
      <path d="M32 50V30" className="stroke-primary-foreground" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 rounded-full", className)}
      aria-label="myhealing home"
    >
      <LogoMark />
      <span className="font-heading text-xl tracking-tight text-foreground">myhealing</span>
    </Link>
  );
}
