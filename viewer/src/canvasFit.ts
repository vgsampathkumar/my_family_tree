// Fit-view padding that accounts for the overlay inspector panel.
//
// The inspector (details / Ask / Insights) floats over the right edge of
// the canvas (--inspector-w: 372px in index.css), so a symmetric fit
// would tuck the rightmost people underneath it. When a panel is open we
// reserve its width (+ breathing room) as right padding instead, so
// "fit" frames the tree in the space actually visible. On narrow screens
// the inspector becomes a bottom sheet (min(72dvh, 640px)), so the
// reservation moves to the bottom.
//
// Note: @xyflow padding numbers are raw pixels (0.18 meant 0px); use
// percent strings for proportional padding and px strings for the panel.

export type FitPaddingUnit = `${number}%` | `${number}px`;
export interface FitPadding {
  top: FitPaddingUnit;
  right: FitPaddingUnit;
  bottom: FitPaddingUnit;
  left: FitPaddingUnit;
}

const BASE = "6%";
/** Inspector width (372px) + gap so nodes clear the panel edge. */
export const INSPECTOR_RESERVE_PX = 396;
/** Viewport width at/below which the inspector is a bottom sheet. */
export const SHEET_BREAKPOINT_PX = 860;

export function fitPadding(
  panelOpen: boolean,
  viewportWidth: number,
  viewportHeight: number,
): FitPadding {
  const padding: FitPadding = { top: BASE, right: BASE, bottom: BASE, left: BASE };
  if (!panelOpen) return padding;
  if (viewportWidth <= SHEET_BREAKPOINT_PX) {
    const sheetPx = Math.min(viewportHeight * 0.72, 640) + 16;
    padding.bottom = `${Math.round(sheetPx)}px` as FitPaddingUnit;
  } else {
    padding.right = `${INSPECTOR_RESERVE_PX}px` as FitPaddingUnit;
  }
  return padding;
}

/** fitPadding for the current browser viewport (SSR/test-safe defaults). */
export function currentFitPadding(panelOpen: boolean): FitPadding {
  const w = typeof window !== "undefined" ? window.innerWidth : 1280;
  const h = typeof window !== "undefined" ? window.innerHeight : 800;
  return fitPadding(panelOpen, w, h);
}
