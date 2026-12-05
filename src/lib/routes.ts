/** Central route map — avoids scattering string literals through the app. */
export const routes = {
  landing: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  authCallback: "/auth/callback",
  authConfirm: "/auth/confirm",
  onboarding: "/onboarding",
  home: "/home",
  journey: "/journey",
  journal: "/journey/journal",
  journalNew: "/journey/journal/new",
  mood: "/journey/mood",
  sleep: "/journey/sleep",
  progress: "/journey/progress",
  activities: "/journey/activities",
  saved: "/journey/saved",
  explore: "/explore",
  breathe: "/explore/breathe",
  meditate: "/explore/meditate",
  yoga: "/explore/yoga",
  sleepStudio: "/explore/sleep",
  sounds: "/explore/sounds",
  nutrition: "/explore/nutrition",
  mealPlanner: "/explore/nutrition/planner",
  shoppingLists: "/explore/nutrition/shopping",
  foodDiary: "/journey/food",
  library: "/explore/library",
  therapies: "/explore/therapies",
  news: "/explore/news",
  podcasts: "/explore/podcasts",
  podcastFinder: "/explore/podcasts/manage",
  affirmations: "/explore/affirmations",
  challenges: "/explore/challenges",
  nature: "/explore/nature",
  detox: "/explore/detox",
  admin: "/admin",
  companion: "/companion",
  companionReflections: "/companion/reflections",
  companionProgrammes: "/companion/programmes",
  profile: "/profile",
  profileDetails: "/profile/details",
  profilePreferences: "/profile/preferences",
  profileGoals: "/profile/goals",
  profilePrivacy: "/profile/privacy",
  legalDisclaimer: "/legal/disclaimer",
  legalPrivacy: "/legal/privacy",
  legalTerms: "/legal/terms",
} as const;

/** Paths that require a signed-in user. */
export const protectedPrefixes = [
  routes.onboarding,
  routes.home,
  routes.journey,
  routes.explore,
  routes.companion,
  routes.profile,
  routes.admin,
  "/api/account",
] as const;

/** Paths a signed-in user should skip past. */
export const guestOnlyPaths = [routes.landing, routes.signIn, routes.signUp] as const;

export const journalEntryPath = (id: string) => `${routes.journal}/${id}`;
export const activityPath = (slug: string) => `${routes.activities}/${slug}`;
export const conversationPath = (id: string) => `${routes.companion}?c=${id}`;
export const yogaPracticePath = (slug: string) => `/explore/yoga/${slug}`;
export const recipePath = (slug: string) => `/explore/nutrition/recipes/${slug}`;
export const plannerWeekPath = (weekStart: string) => `/explore/nutrition/planner?week=${weekStart}`;
export const shoppingListPath = (id: string) => `/explore/nutrition/shopping/${id}`;
export const articlePath = (slug: string) => `/explore/library/${slug}`;
export const therapyPath = (slug: string) => `/explore/therapies/${slug}`;
export const podcastPath = (id: string) => `/explore/podcasts/${id}`;
export const challengePath = (slug: string) => `/explore/challenges/${slug}`;
export const programmePath = (id: string) => `${routes.companionProgrammes}/${id}`;

export function isProtectedPath(pathname: string) {
  return protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isGuestOnlyPath(pathname: string) {
  return (guestOnlyPaths as readonly string[]).includes(pathname);
}

/** Only allow same-site relative redirects (prevents open-redirects via ?next=). */
export function safeNextPath(next: string | null | undefined, fallback: string = routes.home) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
