import { BookHeart, CalendarCheck, ChartSpline, Flag, Moon, Route } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { UpcomingAreas } from "@/components/shared/upcoming-areas";

export const metadata: Metadata = { title: "My Journey" };

const areas = [
  { title: "Today's journey", description: "A daily plan shaped by your goals, energy and time.", icon: CalendarCheck },
  { title: "Journal", description: "Private daily, gratitude and reflective journaling.", icon: BookHeart },
  { title: "Mood history", description: "Look back gently over how you've been feeling.", icon: ChartSpline },
  { title: "Sleep", description: "A simple sleep journal and your patterns.", icon: Moon },
  {
    title: "Programmes",
    description: "7, 14 and 30-day journeys, including ones made with your companion.",
    icon: Route,
  },
  { title: "Challenges", description: "Supportive challenges with milestones, never guilt.", icon: Flag },
];

export default function JourneyPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="My Journey"
        title="Your path, one day at a time"
        description="Everything about your personal healing journey will live here."
      />
      <UpcomingAreas
        areas={areas}
        note="Your daily check-ins and goals are already being saved, and they'll appear here as these areas open."
      />
    </div>
  );
}
