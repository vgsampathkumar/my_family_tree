# Phase 5 — Canvas Power-Tools, Relationship Finder & Onboarding

**Branch:** `phase-7-canvas-power-tools` (named before the requirements doc's phase numbering was adjusted — content matches "Phase 5" in the requirements doc)
**Goal:** Directly address user feedback after the first deployment: no way to add a second person/branch without selecting an existing one, no alignment/layout tools, a plain unstyled canvas, and no way to answer "how am I related to X" without re-deriving it by hand. Also triage the larger request (accounts, multi-format AI upload, chat/voice input) into what's buildable without a backend versus what genuinely needs one.

## Always-available Add/Connect (FR-15)

`Toolbar.tsx`'s "+ Add Person" dispatches the existing `ADD_PERSON` action — it already worked standalone at any time (confirmed by reading `graphReducer.ts`: `addPerson(data ?? createBlankGraph(), action.person)` is never gated by an empty-graph check); the only real gap was that `App.tsx` only ever rendered the add-person entry point when the canvas was empty. The fix is a second, always-visible button wired to the same modal/dispatch, not new reducer logic.

"+ Connect People" (`ConnectPeopleModal.tsx`) is new: pick any two existing people (reusing a `PersonPicker` sub-component, exported for reuse by the Relationship Finder too), then choose "A is the spouse of B" / "A is the parent of B" / "B is the parent of A" — translated to the existing `LINK_EXISTING` action, no new reducer surface.

## Alignment & layout presets (FR-16)

Multi-select relies on React Flow's native Shift+click / drag-box selection — `onNodesChange`'s existing `NodeChangeset.applyTo()` call (already wired in Phase 4 for live drag) already threads `selected` flags through to `graph.nodes`, so `selectedNodeIds` is simply `graph.nodes.filter(n => n.selected).map(n => n.id)`, no new event wiring needed. `handleAlign()` computes a target x/y from the selected nodes' current positions and widths/heights (`PERSON_WIDTH`/`PERSON_HEIGHT`/`UNION_SIZE`, now exported from `layout.ts`), applies it immediately to local render state, and persists it via the existing `SET_POSITIONS` reducer action (a batch sibling of Phase 4's `SET_POSITION`) — the same `layoutOverrides` mechanism, just setting several nodes at once.

Three layout presets (`layoutMode` on the graph, read by `buildLayout()`): **Vertical** (today's default, `layered`/`DOWN`), **Horizontal** (`layered`/`RIGHT`), **Hybrid** (ELK's `mrtree` algorithm, which grows in both dimensions rather than committing to one axis — the closest honest match to "depends on depth and width" without inventing a bespoke layout engine). Switching presets clears `layoutOverrides`, since a stale manual drag fighting a freshly-chosen preset would be confusing.

## Canvas style settings (FR-17)

A `styleSettings` object on the graph (background color, node shape, node font size/color, edge color, edge arrow) is applied in `App.tsx`'s existing `styledNodes`/new `styledEdges` memos — no changes to `layout.ts`, which stays purely about structure/position. Semantic colors (the cross-gothram dashed bridge, adopted-edge dotted style) are deliberately left alone by a global edge-color override, so meaningful indicators stay visible even after restyling. This is scoped as a tasteful settings panel, not a full Visio-equivalent shape/connector library — see the requirements doc for the explicit scoping discussion.

## Relationship Finder (FR-18)

`relationshipFinder.ts` builds an adjacency list from `spouse_of`/`child_of` edges and runs a breadth-first search between two chosen people, producing both a plain-English chain ("X is the child of Y; Y is the spouse of Z") and, for common short chains, a single term (Parent, Sibling, Grandparent, Parent-in-law, ...) via a lookup table keyed on the relation sequence. This is explicitly **not** a full kinship-term calculator — culturally-specific distinctions (maternal vs. paternal uncle, etc.) aren't attempted; anything not in the lookup table falls back to the honest hop-by-hop description. No AI, no network call — purely derived from the graph already in memory.

## In-app help (FR-19)

A static, numbered walkthrough (`HelpPanel.tsx`) covering the app's actual current feature set, opened via a "? Help" toolbar button and automatically the first time a blank tree is started. A recorded video/GIF walkthrough was considered but intentionally not built in this pass, to keep the session's scope to something that could be fully verified — a well-written in-app walkthrough covers most of the same "give the user an idea how this works" goal at a fraction of the effort.

## Triage of the larger request

Several asks in the original feedback fundamentally need a backend or paid API and were **not** built here, consistent with every prior round of this project:
- Sign-up/sign-in via email/Google/Facebook/GitHub/Instagram → **Phase 7** (needs real accounts + hosting + OAuth app registration you'd have to do yourself).
- Upload handwritten PDF/JPEG/PNG → **Phase 6** (already-scoped vision-LLM ingestion pipeline).
- Chat/voice interface to build the tree, and free-text natural-language questions → **Phase 8** (needs an LLM + speech-to-text).

## Verification performed

All exercised manually in a real browser (Chrome, via browser automation) using **synthetic placeholder data**:

* `npx tsc --noEmit` and `npm run build` clean.
* Fixed a real layout bug found during testing: `ExportControls`'s wrapper div still had a hardcoded `position: absolute` left over from before it was nested inside a new flex-column toolbar container, causing the two button rows to overlap. Fixed by making it a plain flow element.
* "+ Add Person" confirmed creating standalone, unconnected people at any time (not just on an empty canvas).
* "+ Connect People" confirmed linking two existing people with the correct relation direction, surfaced as a live-updating sentence ("X is the parent of Y") as selections are made.
* **Caught and fixed a real pre-existing reducer bug** while testing this flow: `linkExistingParentChild` only created a `child_of` edge to the specified parent, not to that parent's existing spouse — leaving a union's `children` list and its `edges` array inconsistent (visible as a missing direct edge when two people share a union but only one was ever passed as "the parent"). Fixed so it creates a `child_of` edge to every partner in the joined union, mirroring `addChild()`'s existing behavior.
* **Caught and fixed a real bug in the new relationship finder**: the hop-by-hop sentence builder had the parent/child direction backwards (the simple-term labels like "Parent"/"Sibling" were unaffected, only the verbose fallback sentences were wrong). Fixed and re-verified: re-running the Gamma/Beta lookup after the `linkExistingParentChild` fix correctly returned the direct, single-hop "Parent" relationship instead of a misleading two-hop path.
* Layout presets (Vertical/Horizontal/Hybrid) all render without error on the same small test graph.
* Style settings (background color, node shape, edge color, edge arrow marker) confirmed applying live and round-tripping through an exported JSON.
* Multi-select alignment's underlying position math and persistence path were verified by direct code review and reuse of the already browser-tested Phase 4 `layoutOverrides`/`SET_POSITIONS` mechanism; the Shift+click/drag-box multi-select gesture itself could not be reliably driven through synthetic browser-automation events (React Flow tracks real keyboard state for its multi-select modifier, which synthetic `MouseEvent`/`KeyboardEvent` dispatches don't reliably trigger) — this is a known limitation of testing via this automation layer, not an indication of a product bug. Recommend a quick manual click-through in a real browser session before relying on it heavily.
* Re-ran `scripts/validate-graph.mjs` against the real canonical `family_knowledge_graph.json` afterward — still 0 errors.
