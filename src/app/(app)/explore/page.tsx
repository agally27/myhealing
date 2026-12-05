import { Apple, BookOpen, Leaf, Mic, Newspaper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { UpcomingAreas } from "@/components/shared/upcoming-areas";
import { studioCards } from "@/features/studios/nav";

export const metadata: Metadata = { title: "Explore" };

const upcoming = [
  {
    title: "Nutrition",
    description: "Recipes, gut health and meal planning that respects your allergies.",
    icon: Apple,
  },
  { title: "Healing library", description: "Carefully referenced articles and learning pathways.", icon: BookOpen },
  { title: "Natural therapies", description: "What the evidence does and doesn't say.", icon: Leaf },
  { title: "Research & news", description: "New findings, clearly labelled by strength of evidence.", icon: Newspaper },
  { title: "Podcasts", description: "Hand-picked wellbeing podcasts.", icon: Mic },
];

export default function ExplorePage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Explore"
        title="Discover what helps you"
        description="Practices, learning and inspiration for body and mind."
      />
      <section aria-labelledby="studios-heading" className="space-y-4">
        <h2 id="studios-heading" className="font-heading text-2xl">
          Studios
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {studioCards.map(({ href, title, description, icon: Icon }) => (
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
      <UpcomingAreas
        areas={upcoming}
        note="Our library is being prepared with care. Your interests from onboarding will shape what you see first."
      />
    </div>
  );
}
