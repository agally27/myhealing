import { Compass, House, Sparkles, Sprout, UserRound, type LucideIcon } from "lucide-react";
import { routes } from "@/lib/routes";

export type NavItem = { href: string; label: string; shortLabel: string; icon: LucideIcon };

/** The five primary sections of myhealing. */
export const primaryNav: readonly NavItem[] = [
  { href: routes.home, label: "Home", shortLabel: "Home", icon: House },
  { href: routes.journey, label: "My Journey", shortLabel: "Journey", icon: Sprout },
  { href: routes.explore, label: "Explore", shortLabel: "Explore", icon: Compass },
  { href: routes.companion, label: "AI Companion", shortLabel: "Companion", icon: Sparkles },
  { href: routes.profile, label: "Profile", shortLabel: "Profile", icon: UserRound },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
