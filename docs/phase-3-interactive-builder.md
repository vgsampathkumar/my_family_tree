# Phase 3 — Interactive Tree Builder

**Branch:** `phase-3-interactive-builder`
**Goal:** Let you draw/build a family tree directly in the UI — add people, spouses, children, parents, and link existing people across branches — not just view and print a pre-authored JSON.

## Mutation layer (`viewer/src/graphReducer.ts`)

A `useReducer`-driven, pure-function mutation layer. Actions: `LOAD`, `NEW_BLANK`, `ADD_PERSON`, `ADD_SPOUSE`, `ADD_CHILD`, `ADD_PARENTS`, `LINK_EXISTING`, `UPDATE_PERSON`, `UPDATE_UNION`, `DELETE_PERSON`, `ADD_GOTRA`. Each is backed by an independently testable pure function (e.g. `addSpouse(data, personId, newPerson, existingUnionId?)`).

New ids are prefixed `local-` (`local-person-1`, `local-union-1`, ...), minted by scanning existing `local-*` ids and incrementing — derived entirely from `data`, no hidden counter state. This can never collide with real hand-authored ids (all transliterated-name slugs like `p_seshadri`).

`deletePerson` cascades: strips the person from every union's `partners`/`children` and from `edges`, then deletes any union left with zero partners *and* zero children, and drops any now-dangling `crossFamilyMarriages` entry.

**Cross-family auto-tagging:** linking two people as spouses (whether brand new via Add Spouse, or two already-existing people via Link to Existing Person) auto-appends a `crossFamilyMarriages` entry when their `gotra`/`tree` differ — this is the exact "crucial for cross-branch marriages" case the original design called out, and it means the existing dashed-bridge-edge styling in `layout.ts` picks it up with zero extra manual steps.

## Blank-tree bootstrap

`createBlankGraph()` returns an empty `FamilyKnowledgeGraph`. `FileLoader.tsx` gained a "Start a new blank tree" button. When the loaded graph has zero people, the canvas shows a centered "+ Add the first person" button (same person-creation form used everywhere else). A small "+ Add gothram" inline form (name, optional Tamil label, color swatch) was added to the bottom of `Sidebar.tsx`'s existing gothram-filter list, since a blank tree starts with zero gotras.

## UI entry points

Quick-add actions ("+ Add Spouse", "+ Add Child", "+ Add Parents", "Link to Existing Person", "Delete Person") live in the selected person's **Details panel**, not a hover toolbar on the node — a toolbar would need its own zoom-independent overlay (person cards shrink to near-invisible at the existing `minZoom={0.02}` used for large graphs), while the Details panel is already the click-to-select destination and stays legible regardless of zoom. "+ Add Child" is disabled with a tooltip until the person has at least one union; "+ Add Parents" is disabled once a person already has recorded parents.

`PersonFormModal.tsx` is the shared create-person form (name, gender, gothram, uncertain/deceased), reused for every add-action (rendered twice in sequence for Add Parents: father, then mother). `LinkPersonModal.tsx` adds a searchable picker (built on an extracted `peopleSearch.ts` helper, shared with the Sidebar's existing search) plus a relationship selector.

## Editable Details Panel

`DetailsPanel.tsx` replaced its read-only `<pre>{JSON.stringify(...)}</pre>` dump with real controlled inputs for the modeled Person fields, wired directly to `UPDATE_PERSON` (no separate Save-the-form step — matches the app's existing instant-interaction style). Any field not in a fixed `MODELED_PERSON_KEYS` list still renders read-only underneath ("Other fields") so nothing silently disappears. The panel keys its root element on the selected person/union's id, so switching the selection correctly remounts the form inputs instead of leaking the previous selection's values into otherwise-uncontrolled (`defaultValue`-based) fields — this was caught and fixed during manual testing (see below).

## Re-layout policy

Structural actions (add/link/delete) re-run the full `buildLayout()`, same as the initial file load. Plain field edits do not, since they don't change graph topology and the existing node positions stay valid. No incremental-layout engine — ELK's layered/network-simplex has no simple incremental mode, and a proper one isn't justified for a single-user tool; the full-graph relayout cost (benchmarked at ~7s for the real 706-person dataset in Phase 1) is an accepted, documented tradeoff.

## Persistence (`viewer/src/FileLoader.tsx`, `viewer/src/ExportControls.tsx`)

Feature-detects the File System Access API (`window.showOpenFilePicker`). Where supported (Chrome/Edge), loading a file returns a writable `FileSystemFileHandle`, enabling a "Save" button that writes straight back to the original file. Where unsupported, or for a blank tree with nothing to write back to, an "Export updated JSON" download button is shown instead — same anchor-download pattern already used for PNG/PDF export. No network call either way.

## Dev-only integrity check (`viewer/src/graphIntegrity.ts`)

`findIntegrityIssues(data)` checks dangling edge/union/partner/child references and unknown gotra refs — the subset of `scripts/validate-graph.mjs`'s checks that are meaningful on an in-memory object (the raw-text duplicate-key scan is JSON.parse-specific and stays Node-only). Runs only under `import.meta.env.DEV` after every mutation and `console.warn`s if non-empty; it's a safety net for bugs in the reducer, not a user-facing validator.

## Verification performed

All exercised manually in a real browser (Chrome, via browser automation) using **synthetic placeholder data** — real family data was never fed through the browser-automation path:

* `npx tsc --noEmit` and `npm run build` clean.
* Started a blank tree, created two custom gothrams, added the first person, added a cross-gothram spouse (confirmed the dashed bridge edge **and** the auto-added `crossFamilyMarriages` entry appeared with no manual tagging), added a child, added a second standalone person and linked her to an existing person as "parent" (confirmed "+ Add Parents" correctly disabled afterward), edited fields, and deleted a person — confirmed via an intercepted `Export updated JSON` blob that the cascade correctly stripped the deleted person from unions/edges and only removed unions left with zero partners and zero children.
* Caught and fixed a real bug during this testing: the Details panel's text inputs used uncontrolled `defaultValue`, so switching the selected person without a remount left stale values showing. Fixed by keying the panel's root on the selected person/union id.
* Verified the direct-Save path by mocking `window.showOpenFilePicker` (native file pickers can't be driven by browser automation) to return a fake `FileSystemFileHandle` backed by an in-memory string, exercising the real production open→edit→Save code path end-to-end and confirming the written content reflected the edit.
* Re-ran `scripts/validate-graph.mjs` against the real canonical `family_knowledge_graph.json` afterward — still 0 errors, confirming Phase 3's changes didn't touch Phase 0's validator or its output.
