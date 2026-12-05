import { routes } from "@/lib/routes";

export const editorNav = [
  { href: routes.admin, label: "Content" },
  { href: "/admin/news", label: "News review" },
  { href: routes.podcastFinder, label: "Podcasts" },
] as const;

export const adminOnlyNav = [
  { href: "/admin/users", label: "Members" },
  { href: "/admin/system", label: "System" },
] as const;

export const contentListPath = (key: string) => `/admin/content/${key}`;
export const contentNewPath = (key: string) => `/admin/content/${key}/new`;
export const contentEditPath = (key: string, id: string) => `/admin/content/${key}/${id}`;
