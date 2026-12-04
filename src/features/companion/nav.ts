import { routes } from "@/lib/routes";

export const companionNav = [
  { href: routes.companion, label: "Conversations" },
  { href: routes.companionReflections, label: "Reflections" },
  { href: routes.companionProgrammes, label: "Programmes" },
] as const;
