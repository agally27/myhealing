import { Flag, PhoneOff, Trees } from "lucide-react";
import { routes } from "@/lib/routes";

export const engageNav = [
  { href: routes.challenges, label: "Challenges" },
  { href: routes.nature, label: "Time in nature" },
  { href: routes.detox, label: "Digital detox" },
] as const;

export const engageCards = [
  {
    href: routes.challenges,
    title: "Challenges",
    description: "Short, self-paced challenges. Missing a day never resets anything.",
    icon: Flag,
  },
  {
    href: routes.nature,
    title: "Time in nature",
    description: "Log time outdoors and see how close you are to two hours a week.",
    icon: Trees,
  },
  {
    href: routes.detox,
    title: "Digital detox",
    description: "Plan and reflect on time away from your phone and screens.",
    icon: PhoneOff,
  },
] as const;
