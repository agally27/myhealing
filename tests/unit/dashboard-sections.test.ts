import { describe, expect, it } from "vitest";
import { hiddenFromVisible, visibleSections } from "@/features/dashboard/sections";

describe("dashboard sections", () => {
  it("derives hidden sections and drops unknown ids", () => {
    expect(hiddenFromVisible(["checkin", "goals", "not-a-section"])).toEqual(["affirmation", "snapshot"]);
  });
  it("keeps display order when computing visible sections", () => {
    expect(visibleSections(["affirmation"])).toEqual(["checkin", "goals", "snapshot"]);
    expect(visibleSections([])).toHaveLength(4);
  });
});
