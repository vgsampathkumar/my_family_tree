import { describe, expect, it } from "vitest";
import { detailsVisible, overlayAfterExplicitSelect, toggleOverlay } from "./panelState";

describe("toggleOverlay", () => {
  it("opens an overlay when none is open", () => {
    expect(toggleOverlay(null, "assistant")).toBe("assistant");
    expect(toggleOverlay(null, "insights")).toBe("insights");
  });

  it("closes the overlay when it is toggled again", () => {
    expect(toggleOverlay("assistant", "assistant")).toBeNull();
    expect(toggleOverlay("insights", "insights")).toBeNull();
  });

  it("opening one overlay closes the other (no stacking)", () => {
    expect(toggleOverlay("assistant", "insights")).toBe("insights");
    expect(toggleOverlay("insights", "assistant")).toBe("assistant");
  });
});

describe("detailsVisible", () => {
  it("shows details for a selection when no overlay is open", () => {
    expect(detailsVisible(true, null)).toBe(true);
  });

  it("never renders details behind Ask or Insights", () => {
    expect(detailsVisible(true, "assistant")).toBe(false);
    expect(detailsVisible(true, "insights")).toBe(false);
  });

  it("hides details when nothing is selected", () => {
    expect(detailsVisible(false, null)).toBe(false);
  });
});

describe("overlayAfterExplicitSelect", () => {
  it("closes any overlay so details takes the slot", () => {
    expect(overlayAfterExplicitSelect()).toBeNull();
  });
});
