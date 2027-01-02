# Product Requirements & Implementation Plan
## Paramparai (பரம்பரை) / Vamsavali — Gothram-Aware Family Knowledge Graph

**Brand names:** Two names for the same product — **Paramparai** for Tamil-speaking users, **Vamsavali** for everyone else — detected from the browser's language setting with a one-click override, since this is a heuristic. See FR-22.
**Target Audience:** You (and whoever you hand a link/file to) — no other users for now.
**Goal:** Take the existing scattered JSON/PDF/photo gothram charts (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, Subha's side, etc.) and turn them into one clean, validated JSON file and a nice interactive/printable chart you can browse and search locally.
**Explicitly out of scope for now:** accounts/login (email/Google/Facebook/GitHub/Instagram sign-in), collaborative multi-user editing or RBAC, a database/server, the Vision-LLM handwriting-digitization pipeline, real private/public/email sharing, and collaborative accounts. Handwritten ingestion (Phase 6) and sharing/accounts (Phase 7) remain planned but not built. The chat/voice assistant, originally Phase 8, was promoted on 2027-01-01 to Phase 9 (agentic assistant on open-weights local models) and is in progress — see the Phase 9 section at the end.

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
* **FR-15 Always-Available Add/Connect:** "+ Add Person" creates a new, unconnected person at any time (not just on an empty canvas); "+ Connect People" links any two already-existing people without creating a new person — fixes the earlier gap where extending the tree required a person to already be selected.
* **FR-16 Canvas Alignment & Layout Presets:** Multi-select nodes (Shift+click / drag-box, native React Flow behavior) to align them left/center/right/top/middle/bottom. Three automatic-layout presets — Vertical tree, Horizontal tree, Hybrid tree (grows in both dimensions) — selectable at any time.
* **FR-17 Canvas Style Settings:** Background color, node shape (rounded/rectangle/pill), node font size/color, edge color, and edge arrow style, applied canvas-wide and saved in the graph JSON. Scoped as a tasteful settings panel, not a full Visio-equivalent shape/connector library.
* **FR-18 Relationship Finder:** "How are they related?" computes the shortest relationship path between any two people directly from the graph's spouse/parent-child edges (breadth-first search) — no AI involved. Gives a plain-English label for common relations (parent, sibling, grandparent, ...) and falls back to a hop-by-hop description for anything unusual.
* **FR-19 In-App Help:** A "? Help" button (and an automatic prompt when starting a blank tree) opens a short numbered walkthrough of the app's own features.
* **FR-20 (future, Phase 6) Handwritten/Multi-Format Ingestion:** Upload either a handwritten chart (image/PDF) or a JSON file, auto-detected; the image/PDF path needs a vision-LLM API call and a minimal backend to hold the key, plus a human-in-the-loop review UI before committing. Not built — see Phase 6.
* **FR-21 (future, Phase 7) Privacy & Sharing:** Private by default; optionally public or shared with specific people by email, or real accounts (email/Google/GitHub/etc. sign-in). Needs some hosted backend (at minimum, a shareable-snapshot-link store; at maximum, full accounts/RBAC/OAuth). Not built — see Phase 7.
* **FR-22 Dual Brand Names:** The app displays as "Paramparai" for Tamil-locale browsers and "Vamsavali" otherwise (`navigator.languages`, heuristic), with a persistent one-click toggle to override the guess — since this is a guess, not a guarantee, a user whose device language doesn't match their actual audience can always correct it, and the choice is remembered (`localStorage`) across visits.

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

### Phase 5: Canvas Power-Tools, Relationship Finder & Onboarding
* "+ Add Person" and "+ Connect People" toolbar actions, always available regardless of selection or whether the canvas is empty (FR-15) — fixes the gap where the tree could only be extended from an already-selected person.
* Multi-select alignment (left/center/right/top/middle/bottom) computed from current node positions and committed via the existing `layoutOverrides`/`SET_POSITIONS` mechanism from Phase 4; three ELK layout presets — Vertical (`layered`/`DOWN`), Horizontal (`layered`/`RIGHT`), Hybrid (`mrtree`, grows in both dimensions) (FR-16).
* A canvas-wide style settings panel (background color, node shape/font, edge color/arrow) stored in `styleSettings` on the graph and applied in `App.tsx`'s node/edge styling pass (FR-17).
* `relationshipFinder.ts`: a pure breadth-first search over the graph's spouse/parent-child edges, with a lookup table of plain-English labels for common short relation chains (parent, sibling, grandparent, parent-in-law, ...) and a hop-by-hop fallback description for anything longer or unusual (FR-18). No AI, no network call.
* An in-app "? Help" walkthrough, shown on demand and automatically when starting a blank tree (FR-19).
* Two real bugs were found and fixed while building/testing this phase: `linkExistingParentChild` was only creating a `child_of` edge to the specified parent, not to that parent's existing spouse too, leaving a union's `children` list and its `edges` inconsistent; and the relationship-finder's sentence builder had the parent/child direction backwards (the simple-term labels were unaffected — only the verbose hop-by-hop sentences were wrong).

### Phase 6: Handwritten/Multi-Format Ingestion (not built — architecture only)
* Extend the upload surface to accept images/PDF alongside JSON; auto-detect which was given (try `JSON.parse`, fall back to MIME/magic-byte sniffing for image vs. PDF) before routing to the existing JSON-load path or a new ingestion path.
* The image/PDF path needs one serverless function to hold a vision-LLM API key server-side (the first piece of secret state this app has ever needed) and call a vision-capable model with a structured-extraction prompt, returning draft people/edges with per-field confidence.
* A human-in-the-loop split-screen review UI (original scan alongside editable draft entities) commits accepted entities via the existing reducer actions; the "merge with an existing person" step reuses `LinkPersonModal`/`peopleSearch.ts` as-is.
* Cost/complexity callout: this is the single feature in the whole requirements list that needs any backend or recurring external API cost — everything else stays at $0/month with no server.

### Phase 7: Privacy & Sharing, Accounts (not built — architecture only)
* **Tier A (recommended starting point):** a cheap shareable read-only link to an uploaded JSON snapshot — one small storage/KV backend, no accounts. "Private" (default) = nothing ever uploaded, i.e. today's status quo. "Public" and "share by email" both reduce to whether the link is handed out narrowly or posted openly; no real per-person access control or revocation beyond deleting the snapshot.
* **Tier B (the fuller SaaS vision):** real per-user accounts (email/Google/Facebook/GitHub/Instagram sign-in), a hosted database (Postgres + Row-Level Security) replacing "the JSON file IS the backup," Owner/Editor/Viewer roles, server-enforced access control, and collaborative multi-user editing with living-person privacy masking — materially bigger and costlier ($25–60+/mo), and where an opt-in cross-tree discovery directory for other families could eventually live. Each OAuth provider (Google/Facebook/GitHub/Instagram) requires you to register a developer app and obtain client credentials — a step only you can do, not something buildable sight-unseen.
* The canonical JSON's data model (`gotras`/`trees`/people-union-edge graph) is already compatible with either tier without needing a rewrite.

### Phase 8: Chat/Voice Assistant (superseded by Phase 9)
* A conversational interface (typed or voice-note input) for building the tree by describing relationships in plain language, and for asking free-text questions beyond what FR-18's graph-based finder covers. Needs an LLM call (same backend/cost consideration as Phase 6) plus a speech-to-text service for voice notes. Natural fit to build alongside Phase 6's ingestion backend, once/if that's undertaken, rather than as a separate piece of infrastructure.

---

## Phase 9: Agentic Assistant, Insights & Self-Explanatory UX (in progress, branch `phase-9-agentic-assistant-ui`)

Added 2027-01-01 at Sampath's request. This phase supersedes the old Phase 8 sketch: instead of a paid cloud LLM behind a backend, the assistant is built on **open-weights models running locally**, so there is no per-token cost and family data never leaves the device by default.

### Vision

The app should feel intelligent while you build: it notices what is missing or inconsistent and suggests the next step; you can grow the tree or ask about a distant cousin by typing or speaking plain language; and the interface explains itself through affordances and empty states, not help text.

### Functional requirements (continuing FR numbering)

* **FR-23 Insight Engine:** A deterministic, pure-function module (`insightEngine.ts`) continuously analyses the graph and surfaces dismissible insights, each with a plain-language suggested next step: orphan (unconnected) people; named-but-unlinked parents/spouses (freeform name fields with no graph link); single-recorded-parent unions; possible duplicates (exact name, alias collision, near-identical names); gothram problems (unknown gothram, child matching neither parent, same-gothram marriage to verify); uncertain and placeholder records. Insights are sorted action → review → info and shown in a panel with a live count badge; clicking one selects the person.
* **FR-24 Chat Commands (typed):** A chat panel accepts natural commands to build the tree ("add person …", "add spouse … to …", "add child … to …", "connect … and … as spouses", "… is the parent of …") and to ask questions ("how is X related to Y?", "find …", "what needs attention?"). Ambiguous names produce a clarification listing candidates, never a guess. Every mutation goes through the existing `graphReducer` actions, so chat edits are identical to click edits.
* **FR-25 Voice Commands:** The same commands can be spoken via the Web Speech API (`SpeechRecognition`, locale-aware) with a visible listening state; browsers without it show a graceful "typing works everywhere" fallback. Speech synthesis (spoken replies) is a later milestone, opt-in only.
* **FR-26 Agentic Tool Layer:** All assistant capabilities are exposed as a typed tool registry (`AGENT_TOOLS` in `commandParser.ts`: add_person, add_spouse, add_child, connect_spouses, connect_parent_child, find_relationship, search_people, get_insights) with JSON-schema parameters. The rule-based parser (Milestone 1) and the LLM (Milestone 2) both call these tools; neither touches the graph directly.
* **FR-27 Ground-Truth Rule:** Relationship answers and insights MUST come from the deterministic engines (`relationshipFinder.ts`, `insightEngine.ts`) via tool calls. The LLM translates language ↔ tool calls and phrases replies; it must never state a relationship, date, or gothram from its own memory. If a tool returns "not found/ambiguous", the assistant says so and asks.
* **FR-28 Open-Weights LLM (no token burn):** Milestone 2 adds a local LLM for free-form phrasing beyond the rule parser. Options evaluated:
  * **Ollama (recommended primary):** user runs a small open-weights model (e.g. Qwen2.5/Llama 3.x 3–8B class, tool-calling capable) on their own machine; the static app calls `http://localhost:11434`. Zero token cost, data never leaves the device, best quality per effort. Downside: one-time install; not available to casual visitors.
  * **WebLLM / Transformers.js (recommended fallback):** model runs in-browser via WebGPU/WASM, downloadable once and cached. Zero install and zero token cost, fully private; downside is a large first download and weaker small-model reasoning — acceptable because tools do the real work.
  * Cloud APIs are explicitly rejected as the default (token cost + private family data leaving the device). An opt-in, user-supplied-key cloud option may be considered later, off by default, with a clear privacy warning.
  * If no LLM is reachable, the Milestone-1 rule parser remains fully functional — the assistant degrades, never breaks.
* **FR-29 Self-Explanatory UX:** Landing screen teaches by offering three obvious paths (try sample / open file / start blank) as cards describing outcomes, not features. Empty canvas explains the one-person-at-a-time growth model in place. Toolbar actions carry outcome labels and tooltips ("Ask", "Insights (n)"); suggestion chips in chat show example phrasings; progressive disclosure keeps advanced canvas tools out of the first-run path. Target: a first-time family member succeeds without opening Help.
* **FR-30 Undo:** Every mutation (click, chat, or voice) is one-click reversible via an Undo button backed by a capped snapshot history (50). This is a safety prerequisite for conversational editing.
* **FR-31 Privacy:** Family data never leaves the device by default. Voice recognition uses the browser's built-in service (note: some browsers process speech in their cloud — this must be disclosed in UI copy when voice is first used, Milestone 2). Local LLM endpoints are localhost-only; no analytics, no telemetry.
* **FR-33 Guided First Minute:** On first sample-tree load, a skippable 4-step spotlight tour (Ask → pre-filled relationship question → Insights → add-your-first-person CTA), shown once via localStorage, no tour library. Accept: new user reaches the relationship-answer aha moment without instructions.
* **FR-34 Story-First Sample:** Demo data framed as a warm fictional family ("The Raghavan family of Thanjavur — 4 generations", clearly fictional) so visitors project their own family onto it.
* **FR-35 Discoveries-First Insights:** Insight panel leads with discoveries (cross-gothram bridges, generations spanned) before corrections; repetitive checks (same-gothram couples) aggregate into one card; toolbar badge counts only action/review items.
* **FR-36 Tamil Kinship Terms:** Relationship answers include the Tamil term (Thatha/Paatti/Appa/Amma/Anna/Akka/Thambi/Thangai/Periyappa/Chithappa/Athai/Mama/Periyamma/Chithi/Mamanar/Mamiyar/Marumagan/Marumagal/Peran/Pethi…) when determinable from path + gender + seniority; otherwise English only — never guessed.
* **FR-32 Proactive Suggestions (later milestone):** While building, the assistant may proactively offer the single most valuable next action (e.g. "Ananya's spouse is named but not linked — add them?") with one-tap accept/dismiss. Never more than one at a time; dismissals are remembered per insight id.

### Architecture

```
Typed text ─┐
            ├─► commandParser (rules, M1) ─┐
Voice ──────┘   LLM tool-calling (M2) ─────┤
                                           ▼
                              AGENT_TOOLS (typed registry)
                                           │
              ┌────────────────────────────┼───────────────────────────┐
              ▼                            ▼                           ▼
     graphReducer actions        relationshipFinder          insightEngine
     (all mutations)             (relationship truth)        (data-quality truth)
```

### Sub-milestones & acceptance criteria

* **M1 — Foundation (this branch, done):** insight engine + panel with dismissals; chat panel with deterministic command parser routed through reducer actions; voice input with fallback; landing/empty-state UX pass; undo. Accept: unit tests for insight engine and parser; build/lint/tests green; sample tree shows insights and answers relationship questions by chat and voice in Chrome.
* **M2 — Local LLM:** Ollama adapter with model picker and connection status; tool-calling loop constrained to AGENT_TOOLS with schema validation of every call; WebLLM fallback spike; voice-privacy disclosure. Accept: free-form phrasings ("my cousin Ravi's wife is Meena, add her") resolve to correct tool calls on a test script; with Ollama stopped, rule parser still works; no network calls except localhost/model download.
* **M3 — Proactive agent:** FR-32 suggestions, multi-step plans ("add Ravi, his wife Meena, and their daughter Ananya") executed as a reviewed batch with single undo, spoken replies (opt-in). Accept: batch plan shown before applying; one undo reverts the whole batch.

---

## Phase 10: Handwritten Family-Tree Photo Ingestion (in progress, branch `phase-10-handwritten-ingestion`)

Added 2027-01-01. This phase builds the ingestion experience sketched as FR-20/Phase 6, but with the Phase 9 privacy stance: **local / open-weights models only by default** — no cloud vision API, no backend holding a key, no per-token cost, and a family's notebook photo never leaves the device. It supersedes the Phase 6 "serverless function + vision-LLM API key" architecture; that option is explicitly rejected as the default for the same reasons as FR-28/FR-31.

### Vision

Many families' trees exist only as a handwritten notebook page — names in Tamil and English, lines drawn between couples and down to children, years and gothram scribbled in the margin. The landing screen offers "📷 Have a handwritten tree?": the user sees a realistic sample notebook page, watches Paramparai read it, reviews every extracted person and relationship (correcting names, excluding mistakes), and only then is an interactive tree built. The same review screen is the destination for a real uploaded photo, whatever extractor produced the draft.

### Functional requirements (continuing FR numbering)

* **FR-37 Handwritten Ingestion Entry Point:** The landing screen carries a fourth card, "📷 Have a handwritten tree?", alongside sample / open-file / start-blank. It opens the ingestion flow: (1) sample notebook view, (2) "Watch Paramparai read it" extraction, (3) human review, (4) interactive tree. The user's own photo can be chosen from the same flow.
* **FR-38 Bundled Sample Notebook:** A realistic, clearly fictional handwritten notebook page ships with the app (programmatically generated SVG: ruled paper, margin line, shaky handwriting-style text with per-name rotation/jitter, Tamil + English names, hand-drawn connecting lines, marginalia, a crossed-out correction; 12–18 fictional people across 3–4 generations). Its structured extraction (the same people/relationships, with per-item confidence) is bundled alongside it, so the demo extraction is honest sample data — labelled as such in the UI — not a claim that OCR ran.
* **FR-39 Extractor Provider Interface:** All extraction goes through one typed `ExtractorProvider` interface (`extract(input) → ExtractionResult` with people, relationships, per-item confidence, warnings, and a status). Providers: `sample` (bundled data, FR-38), `tesseract` (in-browser OCR, integration point), `vision-llm-ollama` (open-weights vision model on the user's own machine via localhost Ollama), `webllm` (in-browser WebGPU model, integration point). Provider output is untrusted: it is normalized/validated (confidence clamped to 0–1, dangling/self/duplicate relationships dropped with warnings) before it ever reaches review.
* **FR-40 Human Review Before Anything Is Built (never silently trust):** Extraction NEVER creates a tree directly. The review screen lists every extracted person (editable name, Tamil name, birth year, gender, confidence badge, include/exclude toggle, confirm/correct affordance) and every extracted relationship (spouse / parent–child, confidence, include/exclude), with low-confidence items visually flagged for a second look. Validation blocks building while an included person has an empty name, an included relationship points at an excluded/missing person, or no person is included. Only the user's explicit "Build my tree" commits, via the existing `LOAD` reducer path — the resulting graph is an ordinary editable tree (search, insights, Ask, export all work unchanged).
* **FR-41 Privacy — Local/Open-Weights Only:** A photo is processed on-device (sample data, in-browser OCR/WebLLM) or by a model on the user's own machine (Ollama on localhost; non-localhost endpoints are refused). No upload, no analytics, no cloud API key. UI copy states this where the photo is chosen. Any future opt-in cloud extractor must be off by default with an explicit privacy warning (same rule as FR-28).
* **FR-42 Honest Degradation for Real Uploads (never fake OCR):** Uploading a real photo runs the provider interface; if no local model is configured/reachable, the app says so plainly and guides the user into manual review entry — the same review screen, where they type the people and relationships they can see in their photo (shown alongside for reference) — rather than inventing OCR results or silently doing nothing. The photo preview stays in browser memory only (object URL), never persisted or transmitted.
* **FR-43 Provenance & Uncertainty in the Built Tree:** People created from ingestion carry a note recording that they came from a handwritten-photo extraction reviewed by the user; low-confidence extractions (< 0.80) are marked `uncertain` in the graph so the existing badge/insight machinery keeps flagging them until verified. Gothram names read from the page become gotra records; cross-gothram unions are tagged as bridges exactly as hand-built ones are.
* **FR-44 Review-to-Graph Correctness:** The review→graph conversion is a pure, unit-tested function: excluded people/relationships vanish cleanly (no dangling edges/unions), a child of two spouses attaches to that couple's union, a child with one recorded parent gets a single-parent union (never implying the other spouse is a parent), duplicate spouse pairs collapse to one union, and the result passes the graph integrity check.

## Phase 11: North-India coverage, gotra combobox, demo music (branch `phase-11-north-india-gotra`)

Research: `docs/north-india-gotra-research.md`. Headline: gotra exogamy is
pan-Indian and strongest in North India (incl. the 3/4-gotra rule avoiding
the mother's gotra); surname ≠ gotra. Naming: Paramparai (Tamil) +
Vamsavali/वंशावली (pan-India) with Hindi tagline "आपके परिवार का वंश वृक्ष".

* **FR-45 Region Profile + Surname/Mother's Gotra:** Optional graph-level `regionProfile` (`south` gothram-led | `north` gotra+surname | `pan-india`) with sidebar selector, and optional person fields `surname`, `clan`, `motherGotra`. Schema stays `family-knowledge-graph/2`; old files load unchanged; validator accepts the new fields. Insights add a mother's-gotra marriage check (3/4-gotra rule, review) and a same-surname/different-gotra note (info: surname is not gotra).
* **FR-46 Searchable Gotra Combobox:** Everywhere a gotra/gothram is edited (add person, details panel, handwritten review, sidebar add-gothram) the picker is type-to-filter over a ~70-entry catalogue (Saptarishi + Agastya roots, common gotras, Agarwal and Jat/Punjabi community gotras labelled by group) plus gotras already in the tree. Spelling variants normalise to canonical names (Bharadwaj → Bharadwaja); custom entries are always allowed and create the gotra record on save.
* **FR-47 Demo Video Music:** The demo video carries light Indian instrumental music symbolising a big family — tanpura drone, veena-style plucked Mohanam phrases, manjira shimmer — 100% originally synthesised (`scripts/generate-demo-music.py`, no samples, royalty-free by construction), mixed under the captions with fades, file < 3 MB.

### Architecture

```
Landing card ─► Sample notebook view ──"Watch Paramparai read it"──┐
     │                                                              ▼
     └─► Upload own photo ─► ExtractorProvider.extract() ─► normalize/validate
              sample │ tesseract │ vision-llm-ollama (localhost) │ webllm
                    │ (none configured → honest guidance + manual entry)
                    ▼
             Review screen (edit / include-exclude / confirm, confidence)
                    │  explicit "Build my tree" only
                    ▼
             reviewToGraph() ─► dispatch LOAD ─► existing interactive tree
```

### Acceptance criteria

* Landing shows the handwritten card; sample flow reaches an interactive tree of the notebook's 15 fictional people with correct couples/children, in ≤ 4 clicks from the card.
* Review screen: renaming a person, excluding a person (and their relationships), and excluding a relationship all change the built tree accordingly; building is blocked with a plain-language reason while the review is invalid.
* Uploading a photo with no local model configured produces guidance + manual entry, and no fabricated people.
* Extractor/review-to-graph logic is unit-tested (provider normalization, sample provider, Ollama localhost-only + mocked response parsing, unconfigured-provider status, review validation, exclusion, single-parent and two-parent union building, integrity-clean output).
* Build, lint, and full test suite green. No network calls in the sample/manual paths; Ollama provider refuses non-localhost endpoints.

## Phase 12: UI expert review + professional redesign (branch `phase-12-ui-redesign`)

Diagnosis: `docs/ui-expert-review.md` (heuristic + visual audit, before/after
screenshots in `demo/before-*.png` / `demo/after-*.png`). Sampath's brief:
"has everything but not organized intuitively, not professional-looking."

* **FR-48 Design System:** Tokens in `viewer/src/index.css` — warm Indian
  heritage palette (deep maroon primary, indigo secondary, gold accent, warm
  paper neutrals), serif display + sans UI type scale, spacing/radius/shadow
  scales, consistent buttons/chips/badges/inputs/menus/modals, visible focus
  rings, AA-minded contrast. Vite scaffold CSS/assets deleted. System fonts
  only — no external network dependencies.
* **FR-49 App Shell + Landing Hierarchy:** Landing hero with handwritten +
  sample as primary CTAs, open-file/start-blank secondary, product visual and
  proof strip. Tree view: top bar (brand, tree title + count, search, Ask,
  Insights, Add person, Undo, More, Export), collapsible left filter panel,
  one right inspector system (details/assistant/insights; bottom sheets on
  mobile), bottom-left zoom, styled minimap, person cards with initials
  avatar + gotra chip + text badges.
* **FR-50 Kinship Labels:** Relationship answers always carry a plain label
  computed from the up/down path (first/second cousins, once/twice removed,
  great-grandparent, aunt/uncle, in-law variants) before the hop-by-hop path
  and Tamil term where determinable.
