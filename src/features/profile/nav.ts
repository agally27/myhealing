import { routes } from "@/lib/routes";

export const profileNav = [
  { href: routes.profile, label: "Overview" },
  { href: routes.profileDetails, label: "Details" },
  { href: routes.profilePreferences, label: "Preferences" },
  { href: routes.profileGoals, label: "Goals" },
  { href: routes.profilePrivacy, label: "Privacy & AI" },
] as const;
