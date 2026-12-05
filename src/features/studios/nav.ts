import { AudioLines, Flower2, Moon, PersonStanding, Wind } from "lucide-react";
import { routes } from "@/lib/routes";

export const studioNav = [
  { href: routes.breathe, label: "Breathe" },
  { href: routes.meditate, label: "Meditate" },
  { href: routes.yoga, label: "Yoga" },
  { href: routes.sleepStudio, label: "Sleep" },
  { href: routes.sounds, label: "Sounds" },
] as const;

export const studioCards = [
  {
    href: routes.breathe,
    title: "Breathe",
    description: "Guided breathing patterns with a calming visual guide.",
    icon: Wind,
  },
  {
    href: routes.meditate,
    title: "Meditate",
    description: "A meditation timer with gentle bells and optional background sound.",
    icon: Flower2,
  },
  { href: routes.yoga, title: "Yoga", description: "Step-by-step practices at your own pace.", icon: PersonStanding },
  {
    href: routes.sleepStudio,
    title: "Sleep",
    description: "A wind-down routine and soft sounds with a sleep timer.",
    icon: Moon,
  },
  { href: routes.sounds, title: "Sounds", description: "Soothing soundscapes for focus or rest.", icon: AudioLines },
] as const;
