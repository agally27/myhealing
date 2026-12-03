import { Apple, AudioLines, BookOpen, Flower2, Leaf, Mic, Newspaper, Wind } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { UpcomingAreas } from "@/components/shared/upcoming-areas";

export const metadata: Metadata = { title: "Explore" };

const areas = [
  { title: "Breathing studio", description: "Guided patterns with a calming visual guide.", icon: Wind },
  { title: "Meditation & yoga", description: "Guided sessions for every level.", icon: Flower2 },
  { title: "Sleep & sound", description: "Sleep stories, nature sounds and timers.", icon: AudioLines },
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
    <div className="space-y-8">
      <PageHeader
        eyebrow="Explore"
        title="Discover what helps you"
        description="Practices, learning and inspiration for body and mind."
      />
      <UpcomingAreas
        areas={areas}
        note="Our studios and library are being prepared with care. Your interests from onboarding will shape what you see first."
      />
    </div>
  );
}
