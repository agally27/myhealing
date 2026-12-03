"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

export type SectionNavItem = { href: string; label: string };

type Props = { items: readonly SectionNavItem[]; label: string };

/** Secondary navigation within a primary section (horizontal, scrollable on mobile). */
export function SectionNav(props: Props) {
  // The path is request-time data: render a static shell, stream the active state in.
  return (
    <Suspense fallback={<SectionNavView {...props} pathname="" />}>
      <LiveSectionNav {...props} />
    </Suspense>
  );
}

function LiveSectionNav(props: Props) {
  return <SectionNavView {...props} pathname={usePathname()} />;
}

function SectionNavView({ items, label, pathname }: Props & { pathname: string }) {
  // The most specific item whose path contains the current page is active.
  const activeHref = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label={label} className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2">
        {items.map((item) => {
          const active = item.href === activeHref;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
                  active && "border-primary bg-primary text-primary-foreground hover:text-primary-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
