import { CalendarRange, Lightbulb, MessageCircleHeart, NotebookPen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { UpcomingAreas } from "@/components/shared/upcoming-areas";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "AI Companion" };

const areas = [
  {
    title: "Conversations",
    description: "Talk things through with a calm, supportive companion.",
    icon: MessageCircleHeart,
  },
  { title: "Personal programmes", description: "Routines and multi-day plans made around you.", icon: CalendarRange },
  {
    title: "Journal reflections",
    description: "Gentle themes from your journal, only if you allow it.",
    icon: NotebookPen,
  },
  { title: "Recommendations", description: "Practices and reading suited to how you're feeling.", icon: Lightbulb },
];

export default function CompanionPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="AI Companion"
        title="Guidance that knows you, with your permission"
        description="Your companion will only ever use what you've chosen to share."
      />
      <UpcomingAreas areas={areas} note="Your companion is being built. Your privacy choices are already in place." />
      <p className="text-sm text-muted-foreground">
        Review what it may use in{" "}
        <Link href={routes.profilePrivacy} className="font-semibold text-primary hover:underline">
          Profile → Privacy & AI
        </Link>
        . The companion offers wellbeing support, never medical diagnosis or treatment.
      </p>
    </div>
  );
}
