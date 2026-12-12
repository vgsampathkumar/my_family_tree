# Product Requirements & Implementation Plan
## Gothram-Aware Family Knowledge Graph — Personal Viewer

**Target Audience:** You (and whoever you hand a link/file to) — no other users for now.
**Goal:** Take the existing scattered JSON/PDF/photo gothram charts (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, Subha's side, etc.) and turn them into one clean, validated JSON file and a nice interactive/printable chart you can browse and search locally.
**Explicitly out of scope for now:** accounts/login, collaborative multi-user editing or RBAC, a database/server, the Vision-LLM handwriting-digitization pipeline, and real private/public/email sharing. These are deliberately planned but not built — see Phase 5 (Handwritten/Multi-Format Ingestion) and Phase 6 (Privacy & Sharing) below.

---

## 1. Current State

* `family_knowledge_graph.json` (schema `family-knowledge-graph/2`) — the newer, more complete canonical file with `gotras`, `trees`, and per-branch `roots`.
* `family_graph.json` — an older/alternate version; needs to be diffed against the canonical file and either merged in or retired.
* A pile of source PDFs/PNGs/JPEGs (Visio charts, handwritten notebook photos, per-gothram exports) that were the original inputs — kept as reference/provenance, not re-ingested automatically right now.

## 2. Functional Requirements (Personal Viewer)

* **FR-1 Single Canonical JSON:** One reconciled `family_knowledge_graph.json` is the source of truth. No database — the app reads this file directly (static import or `fetch` of a local/static-hosted file).
* **FR-2 Validation:** A script checks the canonical JSON for:
  * Duplicate person/union/edge IDs.
  * Dangling edge references (edge points to a person/union ID that doesn't exist).
  * Empty placeholder nodes.
  * Missing/unknown gotra references.
  * Outputs a plain-text/console report; nothing is auto-fixed without review.
* **FR-3 Interactive Graph View:**
  * Render generational layout via **React Flow + ELK.js**.
  * Person cards show: name, Tamil label, gothram color badge, birth/death years, uncertain (`?`) / confirmed (✓) badges.
  * Union nodes show marriages, with cross-gothram marriages visually distinguished (e.g. dashed bridge line).
* **FR-4 Search & Filter:**
  * Instant search by English name, Tamil label, or alias.
  * Filter/highlight by gothram or branch.
* **FR-5 Editable Details Panel:** Clicking a person shows an editable form for their core fields (name, gender, gothram, uncertain/deceased flags, aka, aliases, notes), plus any other unmodeled fields read-only underneath so nothing is silently dropped. Edits apply instantly (no separate Save-the-form step) and the JSON file itself is still the ultimate save target — see FR-9.
* **FR-6 Print/Export:** Export the current view as PNG or PDF suitable for printing/sharing with family at a reunion.
* **FR-7 Interactive Tree Builder:** Quick-add actions on the selected person — "+ Add Spouse", "+ Add Child", "+ Add Parents", "Link to Existing Person" — so a tree can be drawn/extended directly in the UI, not only imported. Linking two people whose gothram/branch differ auto-tags the union as a cross-family marriage, reusing the existing bridge-edge styling. Includes Delete Person with cascading cleanup of now-empty unions/edges.
* **FR-8 Blank-Tree Bootstrap:** A "Start a new blank tree" entry point alongside JSON load, a first-person prompt on an empty canvas, and in-app creation of custom gothrams (name, Tamil label, color) — so a tree can be built from nothing, not just edited from an existing file.
* **FR-9 Local Persistence:** Edits are saved back to disk without a backend. Where the browser supports the File System Access API (Chrome/Edge), a "Save" button writes directly back to the opened file. Elsewhere, an "Export updated JSON" download button is the fallback — same anchor-download pattern already used for PNG/PDF export.
* **FR-10 Richer Person Schema:** First Name (mandatory on new people, UI-enforced not schema-enforced), Last Name, Date of birth, Birth star, Place of birth, and freeform Father's/Mother's/Spouse Name + # of kids/sons/daughters, grouped into collapsible Identity / Vital stats / Family / Notes sections. "Sex" is modeled via the existing Gender field (no separate field); "Alias" is modeled via the existing `aka` field (now also present on the create form, not just the edit panel).
* **FR-11 Linked-Person Resolution:** The freeform Father's/Mother's/Spouse Name fields are text fallbacks for before the real relationship is linked. A "Link…" button next to each opens the existing person picker (relation pre-selected) and, once confirmed, clears the freeform text — the graph edge/union becomes the source of truth.
* **FR-12 Editable Edges:** Clicking a relationship line (not just a person/union node) opens a small panel to set a relationship note and an "adopted" flag, matched by (union, person) rather than a raw edge id, since one visual line can represent more than one underlying edge record (e.g. a child with two parents).
* **FR-13 Persisted Manual Layout:** Dragging a node to reposition it sticks — positions are stored in the graph JSON itself (`layoutOverrides`) and overlaid on top of the automatic ELK layout, so they round-trip through save/export. A "Reset Layout" button clears all overrides and re-runs pure automatic layout.
* **FR-14 JPEG Export:** A third raster export format alongside PNG/PDF.
* **FR-15 (future, Phase 5) Handwritten/Multi-Format Ingestion:** Upload either a handwritten chart (image/PDF) or a JSON file, auto-detected; the image/PDF path needs a vision-LLM API call and a minimal backend to hold the key, plus a human-in-the-loop review UI before committing. Not built — see Phase 5.
* **FR-16 (future, Phase 5/6) Privacy & Sharing:** Private by default; optionally public or shared with specific people by email. Needs some hosted backend (at minimum, a shareable-snapshot-link store; at maximum, full accounts/RBAC). Not built — see Phase 6.

## 3. Non-Functional Requirements

* **NFR-1 No backend required:** Plain static site (Vite or Next.js static export) that can run with `npm run dev` locally, or be deployed to a free static host (Vercel/GitHub Pages) if you want a shareable link. No server, no auth, no database.
* **NFR-2 Cost:** $0/month.
* **NFR-3 Performance:** Your graph (a few hundred nodes across 5+ branches) should load and lay out in well under a second — this is not a concern at this scale.
* **NFR-4 i18n/Typography:** Clean Tamil rendering (e.g. Noto Sans Tamil) alongside English, since names and gothrams are bilingual.
* **NFR-5 Data safety:** Since there's no DB, the JSON file itself *is* the backup. Keep it in version control (git) so every edit is recoverable; no separate snapshot/versioning system needed yet.

## 4. Phase Plan

### Phase 0: Data Reconciliation (do this first)
* Diff `family_graph.json` against `family_knowledge_graph.json` — confirm the newer file is a strict superset, or merge in anything missing (e.g. branches/people only present in the older file).
* Retire the older file once reconciled (or keep it in an `archive/` folder for provenance).
* Write the validator script (Node/TS or Python) described in FR-2 and run it against the canonical file; fix any duplicate IDs or dangling edges it finds.

### Phase 1: Static Viewer MVP
* Scaffold a minimal Vite/Next.js app that imports the canonical JSON at build time.
* Implement the React Flow + ELK.js layout, gothram color coding, uncertain/confirmed badges, and cross-gothram marriage bridge styling.
* Add search bar and gothram/branch filter toggles.
* Add the read-only details side panel.
* Run locally via `npm run dev`; optionally deploy to Vercel/GitHub Pages free tier for easy access from any device.

### Phase 2: Print/Share Polish
* Add PNG/PDF export of the current viewport or full laid-out tree, with a gothram legend and title header, for printing at family gatherings.
* Optional: subtree collapse/expand and focus mode (ancestors/descendants of a selected person) if the full graph gets visually crowded.

### Phase 3: Interactive Tree Builder
* Pure-function mutation layer (`graphReducer.ts`) behind a `useReducer`, covering add spouse/child/parents, link-existing-person, field edits, delete-with-cascade, and custom-gothram creation. New ids use a `local-*` prefix so they can never collide with real hand-authored ids.
* Blank-tree bootstrap (`createBlankGraph`) and a first-person prompt on an empty canvas.
* Quick-add actions and an editable form live in the selected person's Details panel (not a node hover toolbar — this is a single-user, non-time-pressured tool, and the panel stays legible at any zoom level, unlike a toolbar on a node that can shrink to near-invisible on a large graph).
* Linking two existing people as spouses auto-tags the union in `crossFamilyMarriages` when their gothram/branch differ, so the existing dashed-bridge styling picks it up with no extra step.
* Structural edits (add/link/delete) re-run the full ELK layout; plain field edits (typing in a text box) do not, since they don't change graph topology.
* Local persistence via the File System Access API with an automatic fallback to a plain JSON download on browsers that lack it (Firefox/Safari) — see FR-9.
* A dev-only integrity check (`graphIntegrity.ts`, a trimmed browser-safe subset of `scripts/validate-graph.mjs`'s checks) runs after every mutation and warns to the console if it ever finds a dangling reference — a safety net for reducer bugs, not a user-facing validator.

### Phase 4: Richer Schema & Canvas Editing
* Extend `Person`/`NewPersonInput` with firstName, lastName, dob, birthStar, placeOfBirth, and freeform fatherName/motherName/spouseName/numberOfKids/numberOfSons/numberOfDaughters (FR-10) — all additive/optional, so the 706 existing real records are untouched.
* First Name + Gothram become mandatory on the create form only (UI-level `disabled` validation, not a TypeScript-required property or schema migration); existing records missing either get a small non-blocking "⚠ missing" note in the Details panel, nothing is forced.
* `LinkPersonModal` gains a `lockedRelation` prop so the Details panel's new "Link…" buttons (next to each freeform family field) skip the relation picker and go straight to search (FR-11).
* `Edge` gains optional `relationshipNote`/`adopted`; a new `UPDATE_EDGE` reducer action matches by `(union, personId)` rather than a raw edge id, so editing a relationship applies uniformly even when one visual line represents more than one underlying edge record (FR-12).
* `FamilyKnowledgeGraph` gains an optional `layoutOverrides` map; a `SET_POSITION` action (deliberately excluded from the structural/relayout-triggering action set) commits a node's dragged position into it, and `layout.ts` overlays it on top of ELK's output; `RESET_LAYOUT` clears it (FR-13).
* `ExportControls` gains an `Export JPEG` button alongside PNG/PDF (FR-14).

### Phase 5: Handwritten/Multi-Format Ingestion (not built — architecture only)
* Extend the upload surface to accept images/PDF alongside JSON; auto-detect which was given (try `JSON.parse`, fall back to MIME/magic-byte sniffing for image vs. PDF) before routing to the existing JSON-load path or a new ingestion path.
* The image/PDF path needs one serverless function to hold a vision-LLM API key server-side (the first piece of secret state this app has ever needed) and call a vision-capable model with a structured-extraction prompt, returning draft people/edges with per-field confidence.
* A human-in-the-loop split-screen review UI (original scan alongside editable draft entities) commits accepted entities via the existing reducer actions; the "merge with an existing person" step reuses `LinkPersonModal`/`peopleSearch.ts` as-is.
* Cost/complexity callout: this is the single feature in the whole requirements list that needs any backend or recurring external API cost — everything else in Phases 0–4 stays at $0/month with no server.

### Phase 6: Privacy & Sharing (not built — architecture only)
* **Tier A (recommended starting point):** a cheap shareable read-only link to an uploaded JSON snapshot — one small storage/KV backend, no accounts. "Private" (default) = nothing ever uploaded, i.e. today's status quo. "Public" and "share by email" both reduce to whether the link is handed out narrowly or posted openly; no real per-person access control or revocation beyond deleting the snapshot.
* **Tier B (the fuller SaaS vision):** real per-user accounts (email/OAuth), a hosted database (Postgres + Row-Level Security) replacing "the JSON file IS the backup," Owner/Editor/Viewer roles, server-enforced access control, and collaborative multi-user editing with living-person privacy masking — materially bigger and costlier ($25–60+/mo), and where an opt-in cross-tree discovery directory for other families could eventually live.
* The canonical JSON's data model (`gotras`/`trees`/people-union-edge graph) is already compatible with either tier without needing a rewrite.
