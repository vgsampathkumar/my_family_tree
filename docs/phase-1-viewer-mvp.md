# Phase 1 — Static Viewer MVP

**Branch:** `phase-1-viewer-mvp`
**Goal:** A no-backend, client-only viewer for the canonical `family-knowledge-graph/2` JSON.

## Stack

* **Vite + React + TypeScript** (`viewer/`) — static app, no server, no auth.
* **@xyflow/react** (React Flow) for interactive pan/zoom rendering.
* **elkjs** (`layered` algorithm, direction `DOWN`) for automatic generational layout — parents above, children below, driven purely by the graph's `unions`/`edges` topology.

## How data gets in

There is no bundled or fetched data file. `FileLoader` (`viewer/src/FileLoader.tsx`) uses a plain `<input type="file">`; the browser's native File API reads and `JSON.parse`s the file entirely client-side. No `fetch`/`XHR` call is ever made with the file contents — nothing leaves the browser tab. This is why no personal data needs to be committed to this repo: you load your local (gitignored) `family_knowledge_graph.json` yourself each time you open the app.

## Layout approach (`viewer/src/layout.ts`)

* One ELK node per person and per union.
* Synthetic layout edges: `partner -> union` and `union -> child` (deduplicated), so ELK's layered algorithm naturally places spouses beside their union hub and children one rank below. A `child_of` edge with no recorded union (single known parent) falls back to a direct `parent -> child` edge.
* Rendered with React Flow: person cards (`nodes/PersonNode.tsx`) and small circular union-hub nodes (`nodes/UnionNode.tsx`).

Verified against the real dataset (706 people / 248 unions / 1129 edges): lays out 954 nodes in ~7 seconds with zero overlapping positions.

## Visual encoding (FR-4.2)

* Person card border color = `gotra.color` from the `gotras` dictionary.
* Dashed border + ❓ badge = `uncertain: true`.
* 🪔 badge = `deceased: true`.
* Faded/translucent card = `placeholder: true`.
* Cross-gothram marriage bridges (unions listed in `crossFamilyMarriages`) render as a dashed red edge instead of the default gray spouse edge.

## Search & filter (FR-4.3)

* Sidebar text search matches `name`, `aka`, and `aliases`, case-insensitively.
* Gothram checkboxes toggle per-gotra visibility.
* Both act as **dimming** filters (opacity, not removal) so the graph shape stays legible while highlighting matches — this was chosen over hard filtering so you don't lose context of where a match sits in the tree.

## Details panel (FR-3.1 inspector / FR-2 read-only view)

Clicking any person or union node opens a right-hand panel showing all of that record's raw fields (`DetailsPanel.tsx`). This phase is read-only by design — see the top-level requirements doc for why in-app editing was deliberately deferred.

## Running it

```bash
cd viewer
npm install
npm run dev
```

## Verification performed

* `npx tsc --noEmit` and `npm run build` both clean.
* `buildLayout()` smoke-tested directly against the real 706-person dataset via a throwaway Node script (not committed) — confirmed correct node/edge counts and no overlapping coordinates.
* Manually exercised in a real browser (Chrome, via browser automation) using **synthetic placeholder data** (fake names, two made-up gotras) — confirmed gotra color coding, the uncertain badge, the cross-gothram dashed bridge edge, search dimming, and the details panel all behave as designed. Real family data was deliberately never fed through the browser-automation path to keep it off any screenshot/tool-output channel.
