import { describe, expect, it } from "vitest";
import { fitPadding, INSPECTOR_RESERVE_PX } from "./canvasFit";

describe("fitPadding", () => {
  it("uses symmetric proportional padding when no panel is open", () => {
    expect(fitPadding(false, 1440, 900)).toEqual({
      top: "6%", right: "6%", bottom: "6%", left: "6%",
    });
  });

  it("reserves the inspector width on the right when a panel is open", () => {
    const p = fitPadding(true, 1440, 900);
    expect(p.right).toBe(`${INSPECTOR_RESERVE_PX}px`);
    expect(INSPECTOR_RESERVE_PX).toBeGreaterThan(372); // panel width + gap
    expect(p.left).toBe("6%");
    expect(p.top).toBe("6%");
    expect(p.bottom).toBe("6%");
  });

  it("reserves bottom-sheet height on narrow screens instead", () => {
    const p = fitPadding(true, 390, 800);
    expect(p.right).toBe("6%");
    // min(72dvh, 640px) + 16px gap
    expect(p.bottom).toBe(`${Math.round(Math.min(800 * 0.72, 640) + 16)}px`);
    const tall = fitPadding(true, 390, 1200);
    expect(tall.bottom).toBe("656px");
  });
});
