# Phase 4 — Richer Schema & Canvas Editing

**Branch:** `phase-4-schema-canvas-export`
**Goal:** A richer per-person schema, editable relationships (not just people), drag-to-reposition that actually sticks, and a JPEG export option — all without a backend, extending the Phase 3 builder rather than replacing it.

## Node schema extension (`viewer/src/graphTypes.ts`)

Added optional `Person`/`NewPersonInput` fields: `firstName`, `lastName`, `dob`, `birthStar`, `placeOfBirth`, `fatherName`, `motherName`, `spouseName`, `numberOfKids`, `numberOfSons`, `numberOfDaughters`. All additive and optional — the 706 real records are untouched. `name` stays the canonical display identity; `PersonFormModal` auto-fills it from `firstName + " " + lastName` once (not an ongoing sync) as a convenience default.

Two requested fields were deliberately **not** added as new properties, to avoid duplicate concepts with no behavioral difference: "Sex" maps onto the existing `gender` field, and "Alias" maps onto the existing `aka` field (now also exposed on the create form, not just the edit panel).

Mandatory First Name + Gothram are enforced **only** in `PersonFormModal.tsx`'s submit-disable logic (`disabled={!name.trim() || !firstName.trim() || !gotra}`) — not a TypeScript-required property or a schema migration, so the two existing real placeholder records without a gotra keep working untouched. Existing records missing either field get a small non-blocking "⚠ missing" note in `DetailsPanel.tsx` only.

## Form layout (`viewer/src/DetailsPanel.tsx`, `viewer/src/PersonFormModal.tsx`)

The now ~16 person fields are grouped into collapsible native `<details>` sections (same pattern already used for "Other fields" in Phase 1): **Identity** (open by default), **Vital stats**, **Family (unlinked text)**, **Notes**. `MODELED_PERSON_KEYS` was extended so none of the new fields fall into the read-only "Other fields" dump.

## Link-resolution affordance

`LinkPersonModal.tsx` gained an optional `lockedRelation` prop — when set, it skips the relation `<select>` and goes straight to search. `DetailsPanel.tsx`'s Father's/Mother's/Spouse Name fields each got a "Link…" button wired to this, dispatching the **existing** `LINK_EXISTING` action (no new reducer code) and clearing the freeform text field on success.

## Editable edges (`viewer/src/graphReducer.ts`, `viewer/src/layout.ts`, `viewer/src/App.tsx`, `viewer/src/DetailsPanel.tsx`)

`Edge` gained optional `relationshipNote`/`adopted`. Edges have no `id` in this schema, so a new `updateEdge(data, match: {union?, personId}, patch)` matches by **(union, person)** rather than a raw `(from, to)` pair — deliberately looser than the plan's original `(from, to, union)` idea, because a single visual "child" line in the canvas can represent *two* underlying `child_of` records (one per parent), and matching by person sidesteps having to force the user to pick a specific parent; the patch applies uniformly to every edge touching that person within that union. `layout.ts` attaches `{union, personId}` to each rendered edge's `data` so `onEdgeClick` in `App.tsx` can resolve the match directly, no synthetic-id parsing needed. Adopted child edges render with a dotted stroke.

## Persisted drag positioning

`FamilyKnowledgeGraph` gained an optional `layoutOverrides: Record<string, {x,y}>` (keyed by node id, `union:`-prefixed for unions). A new `SET_POSITION` action (deliberately **not** in `STRUCTURAL_ACTION_TYPES`, so a drag never triggers a relayout that would immediately undo itself) commits a dragged position; `RESET_LAYOUT` clears all overrides and **is** structural. `layout.ts` overlays any override on top of ELK's computed position. `App.tsx` wires `onNodeDragStop` to dispatch `SET_POSITION`, and a live-drag `onNodesChange` (required because `@xyflow/react` v13's controlled-mode `NodeChangeset.applyTo()` API needs explicit wiring for drag frames to render at all) applies intermediate positions to local render state without touching the graph/JSON until drag-stop.

## JPEG export (`viewer/src/ExportControls.tsx`)

Added `exportJpeg()`, identical to `exportPng()` except the final `canvas.toDataURL("image/jpeg", 0.92)` call — `renderComposedCanvas()` already paints a white background first, so there's no transparency-loss concern.

## Verification performed

All exercised manually in a real browser (Chrome, via browser automation) using **synthetic placeholder data** — real family data was never fed through the browser-automation path:

* `npx tsc --noEmit` and `npm run build` clean.
* Confirmed the mandatory-field UI validation (Add button stays disabled until First Name + Gothram are both set) and the auto-fill of the display name from First/Last Name.
* Used "Link…" to resolve a freeform Mother's Name into a real linked parent; confirmed via an intercepted JSON export that the freeform field was cleared and the real `child_of` edge was created, and that "+ Add Parents" correctly became disabled afterward.
* **Caught and fixed a real bug during this testing**: the freeform family-name inputs use uncontrolled `defaultValue`, so clearing one via the Link button updated the underlying data correctly but left the input showing stale text until the whole panel remounted. Fixed by keying each of the three inputs on its own current value (`key={person.fatherName ?? ""}`), forcing a remount exactly when that field's value changes.
* Clicked a relationship edge, set a note and the "adopted" flag, and confirmed via export that both underlying edge records (one per parent, in a two-parent union) were patched uniformly.
* Dragged a node, confirmed the position survives an export (`layoutOverrides` present in the JSON), then clicked Reset Layout and confirmed the override map cleared.
* Exported JPEG and confirmed (via an intercepted anchor download, since native downloads aren't inspectable through automation) a valid non-empty `data:image/jpeg` payload with the correct filename.
* Re-ran `scripts/validate-graph.mjs` against the real canonical `family_knowledge_graph.json` afterward — still 0 errors, confirming these additive schema changes don't affect the existing validator or data.
