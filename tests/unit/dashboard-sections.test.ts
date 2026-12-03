import { describe, expect, it } from "vitest";
import { dashboardSections, hiddenFromVisible, visibleSections } from "@/features/dashboard/sections";

describe("dashboard sections", () => {
  it("derives hidden sections and drops unknown ids", () => {
    expect(hiddenFromVisible(["checkin", "goals", "not-a-section"])).toEqual([
      "affirmation",
      "journey",
      "snapshot",
      "hydration",
    ]);
  });
  it("keeps display order when computing visible sections", () => {
    expect(visibleSections(["affirmation", "journey", "hydration"])).toEqual(["checkin", "goals", "snapshot"]);
    expect(visibleSections([])).toHaveLength(dashboardSections.length);
  });
  it("shows sections added later to members who customised before they existed", () => {
    // A member who hid "affirmation" in Phase 1 still sees the new sections.
    expect(visibleSections(["affirmation"])).toContain("journey");
    expect(visibleSections(["affirmation"])).toContain("hydration");
  });
});
