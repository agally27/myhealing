import { BookOpen, Leaf, Mic, Newspaper, Sparkles } from "lucide-react";
import { routes } from "@/lib/routes";

export const discoverNav = [
  { href: routes.library, label: "Library" },
  { href: routes.therapies, label: "Natural therapies" },
  { href: routes.news, label: "Research & news" },
  { href: routes.podcasts, label: "Podcasts" },
  { href: routes.affirmations, label: "Affirmations" },
] as const;

export const discoverCards = [
  {
    href: routes.library,
    title: "Healing library",
    description: "Reviewed, referenced articles on mind, body and everyday wellbeing.",
    icon: BookOpen,
  },
  {
    href: routes.therapies,
    title: "Natural therapies",
    description: "What the evidence does and doesn’t say, and how to stay safe.",
    icon: Leaf,
  },
  {
    href: routes.news,
    title: "Research & news",
    description: "New findings, clearly labelled by type of study.",
    icon: Newspaper,
  },
  { href: routes.podcasts, title: "Podcasts", description: "Hand-picked wellbeing podcasts.", icon: Mic },
  {
    href: routes.affirmations,
    title: "Affirmations",
    description: "Words to return to, your own included, as cards you can share.",
    icon: Sparkles,
  },
] as const;
