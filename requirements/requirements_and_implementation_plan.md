# Product Requirements & Implementation Plan
## Gothram-Aware Family Knowledge Graph — Personal Viewer

**Target Audience:** You (and whoever you hand a link/file to) — no other users for now.
**Goal:** Take the existing scattered JSON/PDF/photo gothram charts (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, Subha's side, etc.) and turn them into one clean, validated JSON file and a nice interactive/printable chart you can browse and search locally.
**Explicitly out of scope for now:** accounts/login, multi-user sharing or RBAC, a database/server, the Vision-LLM handwriting-digitization pipeline, and any cloud cost beyond free static hosting. See [Appendix: Future Vision](#appendix-future-vision-deferred) if this ever needs to grow into a shared multi-user app.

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
* **FR-5 Read-Only Details Panel:** Clicking a person shows all their fields (notes, village, kuladeivam, verification status) in a side panel. No in-app editing in this phase — edits happen by hand-editing the JSON and re-running validation.
* **FR-6 Print/Export:** Export the current view as PNG or PDF suitable for printing/sharing with family at a reunion.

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

Everything beyond this (accounts, multi-user editing, handwriting digitization AI, cloud hosting costs, RBAC) is deferred — see below.

---

## Appendix: Future Vision (deferred)

The original plan considered growing this into a full multi-tenant SaaS: email/OAuth login, per-user workspaces with Owner/Editor/Viewer roles, a PostgreSQL + Row-Level-Security backend, a Vision-LLM pipeline to digitize handwritten charts with a human-in-the-loop review UI, multi-user collaboration with living-person privacy masking, and eventually an opt-in cross-tree discovery directory for other families — scaling from $0/mo to $25–60+/mo as adoption grew.

None of that is needed to solve the actual problem (a clean personal chart of your own family's gothrams). If this project later needs to be shared with extended family for collaborative editing, or if digitizing new handwritten charts becomes a recurring need, revisit this appendix — the data model (`gotras` / `trees` / people-union-edge graph) in the canonical JSON is already compatible with that future without needing a rewrite.
