# PROGRESS — Paramparai / Vamsavali

_Last updated: 2027-01-02 (discoverability fix)._ Maintained by Sundu (orchestrator). Update this file at the end of every work session — it is the single source of truth for resuming without losing momentum, regardless of which tool (Muse, Claude Code) did the last session._

## Working model (hybrid)

- **Sundu (here):** audit, planning, code, build/test verification, docs, portfolio polish.
- **Claude Code (Sampath's laptop):** only tasks needing the laptop or private family data (`Sampath_Family_Private/`, the real `family_knowledge_graph.json` — 706 people). Ready-to-paste prompts live in `claude-code-prompts/`.
- **Rule:** private family data never leaves the laptop; the public repo contains zero personal data by design.

## Current state (verified 2027-01-01)

- Repo: github.com/vgsampathkumar/my_family_tree (public). Stack: Vite + React 19 + TypeScript, React Flow (@xyflow/react 13), ELK.js, html-to-image, jsPDF. No backend, $0/month.
- **Done & merged:** Phase 0 data reconciliation + validator; Phase 1 viewer MVP; Phase 2 PNG/PDF export; Phase 3 interactive builder; Phase 4 richer schema/canvas editing/JPEG; Phase 5 canvas power-tools, relationship finder, onboarding; dual branding Paramparai/Vamsavali; Phase 9 agentic assistant & self-explanatory UX (FR-23…FR-36, M1 + new-user experience); Phase 10 handwritten ingestion + demo video + UI simplification (FR-37…FR-44); Phase 11 North-India coverage + gotra combobox + demo music (FR-45…FR-47); Phase 12 UI expert review + professional redesign (FR-48…FR-50). Requirements FR-1…FR-19, FR-22…FR-50 implemented (FR-20/21 superseded/deferred, see below).
- **Not built:** Phase 7 privacy/sharing/accounts (FR-21). Phase 6 handwritten ingestion was built backend-free as Phase 10 (local/open-weights providers + human review); Phase 8 chat/voice was superseded by Phase 9. Remaining LLM work (Phase 9 M2 Ollama/WebLLM adapter, real Tesseract/vision extractor) is local-model plumbing, no paid API.
- **Build verified 2027-01-01:** `npm install` clean (79 packages); `npm run build` (tsc + vite) succeeds in ~2s. Dev server serves HTTP 200.
  - Bundle: main chunk 2,410 kB minified / 759 kB gzip (ELK + jsPDF + html2canvas dominate); total dist 2.8 MB. Vite warns chunk >500 kB — code-splitting opportunity, not a blocker.
  - Lint (oxlint): 0 errors, 1 warning (setState-in-effect, App.tsx:63).
- **Code audit:** ~3,190 LOC across 24 source files. Clean structure: pure mutation layer (`graphReducer.ts`, 363 lines), pure helpers (`layout.ts`, `relationshipFinder.ts`, `peopleSearch.ts`, `graphIntegrity.ts`), components per panel/modal. No TODO/FIXME. Largest file `DetailsPanel.tsx` (550 lines) — acceptable, split only if it grows.
  - **Missing:** screenshots/GIF in README; LICENSE file. (Sample dataset added Task 1; automated tests + CI added Task 3 — 82 Vitest tests, GitHub Actions workflow.)
  - **Dead weight:** unused Vite scaffold assets (`src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`, `.hero` CSS in App.css) — safe to delete.
- **Deployment:** LIVE at https://myfamilytree-dusky.vercel.app (Vercel project `my_family_tree`, connected to GitHub repo, pushes to `main` auto-deploy). URL added to README 2027-01-01. App ships with no personal data, so the public URL is safe.

## Definition of done (portfolio completion)

The project is "complete" for portfolio purposes when a stranger (recruiter, cousin, fellow builder) can, in under 2 minutes:

1. Open a live URL and see the app working **with sample data** (no file needed).
2. Understand what it does and why it's different (Gothram-aware, cross-branch marriage bridges, oral-history confidence) from the README alone — with screenshots/GIF.
3. Trust the engineering: green CI (build + lint + tests), tests covering the pure logic (reducer, relationship finder, validator), no dead scaffold code.
4. See a clear roadmap for Phases 6–8 with honest cost/architecture tradeoffs (already in requirements doc — surface it in README).

Explicitly **not** required for done: accounts, database, AI ingestion, chat assistant. Those are v2, gated on real user demand.

## Remaining work, prioritized (effort / value)

| # | Item | Effort | Value | Notes |
|---|------|--------|-------|-------|
| 1 | Deploy/confirm Vercel live URL + link in README | XS (Sampath: Vercel login) | ★★★★★ | Portfolio needs a clickable demo |
| 2 | Bundled synthetic sample dataset + "Try sample tree" button | S | ★★★★★ | Without it, visitors see an empty file picker |
| 3 | README screenshots/GIF + feature tour | S | ★★★★ | Use sample data only |
| 4 | Unit tests for graphReducer / relationshipFinder / validator (Vitest) | M | ★★★★ | Pure functions — cheap, high signal |
| 5 | GitHub Actions CI (build + lint + test) | XS | ★★★★ | Green badge |
| 6 | Delete dead scaffold assets; fix lint warning; LICENSE | XS | ★★★ | Hygiene |
| 7 | Code-split ELK/jsPDF/html2canvas (lazy import on export) | S–M | ★★★ | 759 kB gzip → much smaller first load |
| 8 | Phase 7 Tier A: shareable read-only snapshot link | M–L + small backend | ★★★ | Only if cousins actually ask; breaks $0/no-backend purity |
| 9 | Phase 6: handwritten-chart ingestion (vision LLM) | L + API cost | ★★ | Portfolio-wow, but ongoing cost + review UI; do as spike first |
| 10 | Phase 8: chat/voice assistant | L + API cost | ★★ | Build only alongside Phase 6 backend |
| 11 | Phase 7 Tier B: accounts/RBAC/collaboration | XL, $25–60/mo | ★ | SaaS vision; not justified for personal tool |

## Next 5 concrete tasks

1. **Sample dataset + "Try sample tree"** (Sundu) — ✅ DONE 2027-01-01
   - Created `viewer/src/sampleGraph.ts`: synthetic 3-gotra (Bharadwaja/Kashyapa/Gautama), 50-person, 4-generation fictional tree ("Sample" surname throughout) exercising 7 cross-gothram marriage bridges, uncertain/deceased badges, an adopted edge, and a layout override. Validated: `scripts/validate-graph.mjs` 0 errors, 0 warnings.
   - "Try sample tree" button on landing screen (`FileLoader.tsx`) loads a deep clone through the existing `LOAD` path (`App.tsx` `handleSample`), so demo edits never mutate the bundled sample.
   - ✅ Accept met: fresh visitor reaches an interactive tree in one click; `npm run build` clean; lint 0 errors (1 pre-existing warning); sample contains zero real names.
2. **Deploy & link** (Sampath + Sundu) — see `claude-code-prompts/01-next-task.md` companion steps; Vercel import, root dir `viewer`.
   - ✅ Accept: live URL loads, sample tree works on phone, URL in README.
3. **Tests + CI** (Sundu) — ✅ DONE 2027-01-01
   - Vitest 5 suite, 82 tests / 6 files, all green: `graphReducer.test.ts` (add/link/delete cascade, cross-family auto-tag, gotra slugify, edge patching, layout/style actions, dispatch), `relationshipFinder.test.ts` (simple terms, hop-by-hop fallback, not-found, shortest path), `layout.test.ts` (ELK node/edge building, bridge/adopted styling, overrides, dangling refs, legacy husband/wife, all 3 modes), `sampleGraph.test.ts` (schema/counts, reference resolution, fictional-only names, union↔edge sync), `pureHelpers.test.ts` (graphIntegrity, peopleSearch), `validator.test.ts` (spawns `scripts/validate-graph.mjs` on fixtures: dangling refs, duplicate ids, warnings).
   - **Bug found & fixed by the new tests:** validator duplicate-id detection never fired (brace-depth tracking missed the second key); rewrote it string-aware. Duplicate person/union ids in hand-authored JSON now correctly error.
   - GitHub Actions `.github/workflows/ci.yml`: on push/PR, Node 22, `npm ci` in `viewer/`, lint, test, build. Tests typechecked via `tsconfig.test.json` (referenced from root tsconfig; app tsconfig excludes test files).
   - ✅ Accept met: `npm test` 82/82 green locally; build clean; lint 0 errors (1 pre-existing warning); workflow committed (goes green once pushed).
4. **README portfolio pass** (Sundu, screenshots need sample data)
   - Hero screenshot/GIF, feature list mapped to FRs, architecture diagram (JSON → reducer → ELK → React Flow), roadmap table, live-demo link.
   - ✅ Accept: README answers what/why/how/roadmap without opening docs/.
5. **Hygiene + bundle** (Sundu)
   - Delete unused scaffold assets, fix App.tsx lint warning, add MIT LICENSE, lazy-load jsPDF/html-to-image in ExportControls.
   - ✅ Accept: lint 0 warnings; main chunk gzip reduced measurably; build clean.

## Phase 9 — Agentic assistant & self-explanatory UX (branch `phase-9-agentic-assistant-ui`)

Requested by Sampath 2027-01-01: intelligent agentic features, chat + voice for building/asking, open-weights LLM (no token burn), self-explanatory UI. Full spec: requirements doc Phase 9 section, FR-23…FR-32.

- **M1 foundation DONE on branch:** deterministic `insightEngine.ts` (orphans, unlinked parents/spouses, single-parent unions, duplicates, gothram issues, uncertain/placeholder) + dismissible Insights panel with count badge; chat panel (`AssistantPanel.tsx`) with typed commands via `commandParser.ts` routed through existing reducer actions; voice input via Web Speech API with graceful fallback; `AGENT_TOOLS` registry = the tool schema the M2 LLM will call (ground-truth rule: LLM never invents relationships); landing three-card UX + teaching empty state; Undo (50-snapshot history) for all mutations.
- **Architecture decision:** Ollama local open-weights model (Qwen/Llama 3–8B class) as primary LLM in M2, WebLLM/Transformers.js in-browser as fallback, cloud APIs rejected by default (cost + privacy). Rule parser remains the always-available degradation path.
- **New-user experience DONE on branch (FR-33…FR-36):** 60-second guided tour on first sample load (spotlight Ask → auto-asked relationship question → Insights → add-first-person CTA; skippable, localStorage once, hand-rolled `GuidedTour.tsx`); story-first sample renamed to "The Raghavan family of Thanjavur — 4 generations (fictional demo)"; insights reframed discoveries-first (cross-gothram bridges + generations cards lead, same-gothram couples aggregated into one review card, toolbar badge excludes discoveries); Tamil kinship terms (`kinship.ts`, deterministic from path+gender+seniority, English fallback) in chat + relationship finder; polish fixes — readable initial camera fit on eldest generations, toolbar backdrop/max-width, details panel shifts left when chat/insights open; shareable `#person=<id>` hash link (full state sharing still later phase). Tests 118 green, build clean, lint 0 errors (1 pre-existing warning), validator 0/0 on sample.
- **Next:** M2 Ollama/WebLLM adapter + tool-calling loop with schema validation; voice-privacy disclosure; then M3 proactive suggestions + reviewed multi-step batches. Push to GitHub still needs credentials so Vercel can deploy this branch's work.
- Merged to `main` and pushed 2027-01-01 via SSH deploy key (write access granted by Sampath); Vercel auto-deploys `main`. Docs: `docs/phase-9-agentic-assistant.md`; README updated with live URL, features, tests/CI.

## Phase 10 — Handwritten ingestion, demo video & UI simplification (branch `phase-10-handwritten-ingestion`)

Full write-up: `docs/phase-10-handwritten-ingestion.md`. Requirements FR-37…FR-44.

- **Step 1 DONE (`0264a75`):** landing card "📷 Have a handwritten tree?" → fictional Devanathan notebook page (generated SVG, 15 people, Tamil/English, crossed-out correction) → "Watch Paramparai read it" → human review (editable names, confidence badges, include/exclude, validation) → interactive tree via existing `LOAD` path. `ExtractorProvider` interface (sample | tesseract | vision-llm-ollama localhost-only | webllm); unconfigured providers guide to manual review entry — never fake OCR, never upload, never silently trust. Low-confidence (<0.80) people marked `uncertain` with provenance note. 21 new tests (139 total).
- **Step 2 DONE (`ec66c3e`):** demo video `demo/paramparai-demo.mp4` — 77.5s, 1280×720, ~1.9MB, captions burned in (+ `demo/paramparai-demo.srt`, poster, `demo/DEMO-SCRIPT.md`). Recorded headless driving the real built app: notebook → review (Shruthi 62% confirmed) → tree → "Karthikeyan's Thatha" → Insights. No TTS in build env: captioned + ambient pad. README demo section + landing-card link to the video on GitHub.
- **Step 3 DONE:** UI simplification from demo friction. One-row toolbar with primary Ask (filled) / Insights (emphasized + count) / Add Person / quiet Undo; secondary actions under accessible overflow menus — More ▾ (Connect People, How are they related?, Layout, Style, Help) and ⬇ Export ▾ (JSON/PNG/JPEG/PDF, Reset Layout; Save stays visible when a file is open); second toolbar row eliminated; alignment controls contextual (2+ selected) with aria-labels. Panel overlap fixed via `panelState.ts`: one overlay at a time (Ask xor Insights), Details never renders behind either (392px shift hack removed, selection preserved), explicit person pick closes overlay and shows Details. Guided-tour targets and accessibility labels preserved. 7 new tests — **146 total green**, build clean, lint 0 errors (1 pre-existing warning).
- Merged to `main` and pushed 2027-01-01 via SSH deploy key (main + `phase-10-handwritten-ingestion` branch); Vercel auto-deploys `main` to https://myfamilytree-dusky.vercel.app.
- **Next:** wire a real extractor (Tesseract.js zero-install and/or Ollama vision model) into the existing provider slots; Phase 9 M2 LLM adapter shares the local-model plumbing.

## Session log

- **2027-01-02: Demo video playback fix.** Landing "Watch demo" previously linked to the GitHub blob page (doesn't play MP4). Video + poster + WebVTT captions now served by the app from `viewer/public/demo/`; landing opens an in-app HTML5 player modal (controls, poster, captions, sound on click). Direct URL: https://myfamilytree-dusky.vercel.app/demo/paramparai-demo.mp4 — always link this, never the GitHub file page.
- 2027-01-01: Repo made public by Sampath; cloned and audited by Sundu. Build/lint/dev verified. This file created. Next: Task 1 (sample dataset).
- 2027-01-01: Task 1 done — synthetic 50-person sample dataset + "Try sample tree" button; validator/build/lint clean. Next: Task 2 (deploy & link, needs Sampath's Vercel login) or Task 3 (tests + CI).
- 2027-01-01: Task 3 done — Vitest suite (82 tests) + GitHub Actions CI; fixed validator duplicate-id detection bug the tests exposed. Next: Task 2 (deploy, needs Sampath) or Task 4 (README portfolio pass).
- 2027-01-01: Phase 9 M1 built on branch `phase-9-agentic-assistant-ui` — insight engine, chat/voice command layer, AGENT_TOOLS registry, UX pass, undo; requirements FR-23…FR-32 added. Next: M2 local LLM (Ollama) or merge after Sampath review.
- 2027-01-01: New-user experience built on Phase 9 branch — guided tour, Raghavan story sample, discoveries-first insights, Tamil kinship terms, demo polish fixes, #person hash links; 118 tests green. Next: push (needs GitHub token) so Vercel deploys, or M2 LLM adapter.
- 2027-01-01: Documentation completed (README live URL/features/tests, docs/phase-9-agentic-assistant.md), Phase 9 merged to `main`, pushed to GitHub via deploy key; Vercel auto-deploy triggered. Next: verify live site, M2 LLM adapter, README screenshots.
- 2027-01-01: Phase 10 step 1 — handwritten family-tree photo ingestion with human review (FR-37…FR-44, `0264a75`); 139 tests green.
- 2027-01-01: Phase 10 step 2 — 78s demo video `demo/paramparai-demo.mp4` (notebook → review → tree → Thatha → insights, `ec66c3e`); README demo section.
- 2027-01-01: Phase 11 — North-India research/naming, region profile + surname/motherGotra, gotra combobox, demo-video music; 153 tests green; merged to main + pushed.
- 2027-01-01: Demo music remix — Sampath heard no music (v1 mean −21 dB, sparse phrases); v2 continuous hook + pulse, mean −15.0 dB / max −2.4 dB verified by ffprobe/volumedetect/loudnorm.
- 2027-01-01: Phase 10 step 3 + finalize — UI simplification (primary Ask/Insights/Add Person, More/Export overflow menus, panel-overlap fix), docs/phase-10-handwritten-ingestion.md, README/PROGRESS current, 146 tests green; merged to `main`, pushed main + phase-10 branch via deploy key; Vercel auto-deploy expected.

## Phase 11 — North-India coverage, gotra combobox, demo music (branch `phase-11-north-india-gotra`)

Sampath's 3 observations 2027-01-01. Research + naming: `docs/north-india-gotra-research.md` — gotra exogamy strongest in North India (3/4-gotra rule), surname ≠ gotra; recommendation: Paramparai (Tamil) + Vamsavali/वंशावली pan-India with Hindi tagline "आपके परिवार का वंश वृक्ष" (VanshVriksh as descriptor, not brand).

- Optional `regionProfile` (south|north|pan-india, sidebar selector) + person `surname`/`clan`/`motherGotra`; schema unchanged, validator accepts. Insights: mother's-gotra match (review), same-surname/different-gotra note (info).
- `gotraCatalog.ts` (~70 entries: Saptarishi+Agastya roots, common, Agarwal/Jat community labelled) + `GotraCombobox.tsx` type-to-filter with alias normalisation (Bharadwaj→Bharadwaja) and custom entry; wired into add-person, details, handwritten review, sidebar add-gothram. Reducer `ensureGotra`/`SET_PERSON_GOTRA`/`SET_REGION_PROFILE`.
- Demo video music: original synthesis (`scripts/generate-demo-music.py`), muxed under captions. V1 mean −21 dB was inaudible on Sampath's iPhone; remixed 2027-01-01 as continuous catchy Hamsadhwani/Mohanam hook + tanpura drone + mridangam-like pulse + manjira, mean −15.0 dB, max −2.4 dB, −12.3 LUFS, AAC-LC stereo 48kHz, faststart, 2.8 MB. No copyrighted track.
- 153 tests green (7 new), build/lint clean.


## Phase 12 — UI expert review + professional redesign (branch `phase-12-ui-redesign`)

Sampath: "has everything but not organized intuitively, not professional-looking."
Diagnosis in `docs/ui-expert-review.md`: no design system (Vite scaffold CSS +
~55 ad-hoc hex colours inline), landing with four equal cards and no primary
action, floating toolbar covering eldest generation, three inconsistent panel
styles, emoji iconography, centred 1126px scaffold column.

- Design tokens + component classes in `viewer/src/index.css` (maroon/indigo/
  gold, warm paper, serif display + sans, spacing/radius/shadow scales, focus
  rings); scaffold CSS/assets deleted; global element styles professionalise
  untouched components. No external fonts/network.
- Landing hero: handwritten + sample primary, open/start secondary, notebook→
  tree visual, Thatha answer card, proof strip, trust line.
- App shell: top bar (brand, tree title/count, search, Filters toggle, Ask,
  Insights+count, Add person, Undo, More, Export), collapsible left filters,
  unified right inspector (details/assistant/insights; mobile bottom sheets),
  bottom-left zoom, styled minimap, person cards (initials avatar, gotra chip,
  text badges), warm dot-grid canvas.
- Cousin kinship labels (`kinshipLabel` in relationshipFinder): first/second
  cousins, removed, great-grandparent, in-law variants — answers now lead with
  the label. 154 tests green, build clean, lint 0 errors (1 pre-existing).
- Before/after screenshots `demo/before-*.png` / `demo/after-*.png` (landing,
  tree, insights, assistant, mobile, handwritten).

## Phase 13 — Launch readiness iteration 2 (branch `phase-13-launch-readiness`)

- Critique of Phase 12 as stranger/UI expert; launch checklist with pass/fail in `docs/launch-checklist.md`.
- Feedback & safety: toast system (save/export/undo/add/delete/reset), confirm-before-delete, inline form validation, friendly bad-file errors, unsupported-browser note, ErrorBoundary, skip link.
- Accessibility: shared focus-trapped `Modal` (role/aria-modal/Esc/focus-restore) for all modals, tour progress + arrow keys, reduced-motion fitView.
- Performance: ELK + jsPDF + html-to-image + handwritten ingestion lazy-loaded; vendor chunks; memo(PersonNode); onlyRenderVisibleElements. Initial JS 2,498 kB → ~591 kB (gzip ~785 → ~189 kB).
- SEO/sharing: meta description, canonical, OG/Twitter 1200×630, prerendered hero, branded favicon (was stock Vite), 404.html, robots.txt, sitemap.xml, print styles (@page landscape, color-adjust).
- 154 tests green, build clean, lint 0 errors (2 warnings). Remaining: LICENSE decision, CanvasView split, ELK worker, apple-touch-icon, exit animations, SR list view, real-data laptop verification.

## Phase 14 — Launch iteration 3 (branch `phase-14-launch-iteration-3`)

- LICENSE: MIT added (© Sampath Kumar; owner can change). apple-touch-icon
  180×180 + icon-192/512 + site.webmanifest + mobile-web-app meta.
- Exit animations: modal/backdrop/menu/toast fade-slide out (170/130/220 ms),
  reduced-motion closes instantly; ModalCloseButton for modal footers.
- Keyboard/ARIA: person pickers (Connect, Link) and top-bar search results
  are combobox+listbox with Arrow/Home/End/Page + Enter + Escape and
  aria-activedescendant; gotra combobox gains aria-controls/activedescendant
  and custom entry in the keyboard cycle; OverflowMenu implements APG menu
  keys (arrows rove, Escape returns focus, Tab closes).
- Dirty-state chip in top bar ("Unsaved changes"), cleared on Save/JSON
  export; beforeunload now keyed to dirty.
- Graph-link validation (`graphIntegrity.ts`): dangling refs, self-links,
  duplicate edges/unions, partner-is-child, ancestry cycles; load-time
  warning toast; reducer refuses self-marriage, duplicate unions, and
  cycle-creating parent-child links. +10 tests (164 total).
- ELK in a Web Worker (elk-api + elk-worker asset) with one-time fallback
  to main-thread bundled ELK; tests/non-browser use bundled directly.
- CanvasView code-split: React Flow lazy-loads only when a tree opens;
  ExportControls decoupled from xyflow (own bounds/viewport math).
  Landing initial JS ≈ 354 kB raw / ≈107 kB gzip (+6 kB CSS), down from
  ~591 kB / ~189 kB gzip. xyflow (244 kB) + ELK worker load on demand.
- Shareable deep links: `?view=sample`, `?view=handwritten`.
- Final launch audit: fresh-eyes screenshots `demo/launch-01…05*.png`
  (landing/sample/handwritten desktop, landing/sample mobile) via headless
  Chromium, zero console errors; mobile top-bar action row fix; meta/OG/
  manifest/icon assets verified 200 with correct sizes.
- Remaining (true blockers only): real-data laptop verification
  (Claude Code prompt 01, Sampath's `C:\sampath\family_tree`), verify
  404/OG on live URL post-deploy, SR list view (future), README screenshot
  refresh optional.
- Polish fixes (2027-01-01): assistant kinship labels singular
  ("first cousin", incl. removed/in-law variants; pluralization audit
  test), top-bar family title tooltip shows full truncated title,
  canvas fit padding reserves inspector width when a right panel is
  open (bottom-sheet height on mobile) via `canvasFit.ts` — also fixes
  xyflow padding 0.18 silently meaning 0px. 168 tests.

## Discoverability fix (2027-01-02)
Sampath, inside the sample tree, couldn't find: start-new-tree, handwritten upload, or the chat/voice interface (mobile top bar was icon-only). Fixes: landing now has three numbered primary path cards (1 Start my own tree, 2 I have a handwritten tree — upload photo, 3 Try sample tree; open-file secondary); mobile top-bar buttons stay labeled (Ask/Insights/Add, scrollable row); More menu leads with New tree / Upload handwritten photo / Open saved file (handwritten reader now opens from inside a tree too); first-run coach mark points at Ask with example commands incl. 🎙 voice (localStorage once); assistant parser understands natural narration relative to the selected person — "my father name is X", "my mother is X", "my grandfather is X" (paternal default, maternal supported), "add my father X", wife/husband/son/daughter/brother/sister, "X is my mother", "my name is X" on empty tree — with clarification instead of guessing when anchor/parent is missing or already recorded (new ADD_PARENT reducer action). Tests 169 green.
