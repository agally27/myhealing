import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { discoverCards } from "@/features/discovery/nav";
import { engageCards } from "@/features/engagement/nav";
import { nutritionCards } from "@/features/nutrition/nav";
import { studioCards } from "@/features/studios/nav";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Explore"
        title="Discover what helps you"
        description="Practices, learning and inspiration for body and mind."
      />
      {[
        { id: "studios", title: "Studios", cards: studioCards },
        { id: "nutrition", title: "Nutrition", cards: nutritionCards },
        { id: "discover", title: "Learn & discover", cards: discoverCards },
        { id: "engage", title: "Challenges & balance", cards: engageCards },
      ].map((section) => (
        <section key={section.id} aria-labelledby={`${section.id}-heading`} className="space-y-4">
          <h2 id={`${section.id}-heading`} className="font-heading text-2xl">
            {section.title}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {section.cards.map(({ href, title, description, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex h-full gap-4 rounded-(--radius) border border-border bg-card p-5 transition-colors hover:bg-muted"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="space-y-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-muted-foreground">{description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
