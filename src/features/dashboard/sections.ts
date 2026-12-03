/** Home dashboard sections a member can show or hide. Order here is display order. */
export const dashboardSections = [
  { id: "checkin", label: "Daily check-in" },
  { id: "affirmation", label: "Today's affirmation" },
  { id: "journey", label: "Today's journey" },
  { id: "goals", label: "Your intentions" },
  { id: "snapshot", label: "Your last 7 days" },
  { id: "hydration", label: "Water today" },
] as const;

export type DashboardSectionId = (typeof dashboardSections)[number]["id"];

const ids = new Set<string>(dashboardSections.map((s) => s.id));

/** Hidden list from the visible selection; unknown ids are discarded. */
export function hiddenFromVisible(visible: readonly string[]): DashboardSectionId[] {
  const visibleSet = new Set(visible.filter((v) => ids.has(v)));
  return dashboardSections.map((s) => s.id).filter((id) => !visibleSet.has(id));
}

export function visibleSections(hidden: readonly string[]): DashboardSectionId[] {
  return dashboardSections.map((s) => s.id).filter((id) => !hidden.includes(id));
}
