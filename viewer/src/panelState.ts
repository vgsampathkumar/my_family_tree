// Right-side panel coordination (Phase 10 step 3, UI simplification).
//
// Demo friction: the person Details panel auto-opened *behind* the Ask /
// Insights panels (shifted left by a magic offset), and Ask + Insights
// could stack on top of each other. The fix is a single overlay slot:
//
// - At most one overlay (Ask or Insights) is open at a time; opening one
//   closes the other, toggling the open one closes it.
// - Details never renders underneath an overlay. The selection is kept,
//   so closing Ask reveals the details of the person the assistant just
//   selected instead of having hidden it behind the chat.
// - An explicit person pick (clicking a node, or a person in Insights)
//   closes the overlay so Details is what the user sees next.

export type OverlayPanel = "assistant" | "insights" | null;

/** Toggle `target`: close it if it is open, otherwise open it (closing any other overlay). */
export function toggleOverlay(current: OverlayPanel, target: Exclude<OverlayPanel, null>): OverlayPanel {
  return current === target ? null : target;
}

/** Explicitly picking a person closes any overlay so Details takes the slot. */
export function overlayAfterExplicitSelect(): OverlayPanel {
  return null;
}

/** Details is visible only when something is selected and no overlay covers the slot. */
export function detailsVisible(hasSelection: boolean, overlay: OverlayPanel): boolean {
  return hasSelection && overlay === null;
}
