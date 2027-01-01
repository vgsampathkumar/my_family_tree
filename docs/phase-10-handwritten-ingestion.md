# Phase 10 — Handwritten family-tree ingestion, demo video & UI simplification

Branch: `phase-10-handwritten-ingestion` (merged to `main` 2027-01-01). Requirements: FR-37…FR-44 in [`requirements/requirements_and_implementation_plan.md`](../requirements/requirements_and_implementation_plan.md).

## Goal

Most Tamil family trees don't start as JSON — they start as a notebook page, drawn by a grandfather, with names in Tamil and English, connecting lines, a crossed-out correction, and a gotram noted in the margin. Phase 10 makes that page a first-class way in: **photo → extraction → human review → interactive tree**, without ever silently trusting a machine reading of someone's family, and without the photo ever leaving the device.

## Step 1 — Handwritten ingestion with human review (`0264a75`)

- **Entry point (FR-37):** the landing screen carries a fourth card, "📷 Have a handwritten tree?", beside Try sample tree / Open your family file / Start from scratch. Flow: sample notebook view → "Watch Paramparai read it" → review → tree. Your own photo can be chosen from the same flow.
- **Bundled sample notebook (FR-38):** a realistic, clearly fictional page — "The Devanathan family of Mayiladuthurai" — generated programmatically (`scripts/generate-sample-notebook.mjs` → `viewer/public/sample-handwritten-tree.svg`): ruled paper, margin line, jittered handwriting-style Tamil + English names, hand-drawn connecting lines, marginalia, a crossed-out "Sruthi → Shruthi?" correction; 15 fictional people. Its structured extraction (`viewer/src/handwritten/sampleExtraction.ts`, per-item confidence) is bundled alongside, so the demo reading is honest sample data, labelled as such — not a claim that OCR ran.
- **Extractor provider interface (FR-39):** all extraction goes through one typed `ExtractorProvider` (`viewer/src/handwritten/extractor.ts`): `sample` (bundled), `tesseract` (in-browser OCR, integration point), `vision-llm-ollama` (open-weights vision model on your own machine), `webllm` (in-browser WebGPU, integration point). Provider output is untrusted and normalized/validated before review: confidence clamped to 0–1, dangling/self/duplicate relationships dropped with warnings.
- **Human review before anything is built (FR-40):** extraction never creates a tree directly. The review screen (`viewer/src/handwritten/HandwrittenIngestion.tsx`) lists every person (editable name, Tamil name, birth year, gender, confidence badge, include/exclude, confirm/correct) and every relationship (spouse / parent–child, confidence, include/exclude); low-confidence items (e.g. Shruthi at 62%) are flagged for a second look. Validation blocks building while an included person has an empty name, an included relationship points at an excluded/missing person, or nobody is included. Only the explicit "🌳 Build my tree" commits, via the existing `LOAD` reducer path — the result is an ordinary editable tree (search, Insights, Ask, export all work unchanged).
- **Privacy — local/open-weights only (FR-41):** a photo is processed on-device or by a model on your own machine (Ollama on localhost; non-localhost endpoints are refused). No upload, no analytics, no cloud API key. The photo preview stays in browser memory (object URL), never persisted or transmitted.
- **Honest degradation (FR-42):** uploading a real photo runs the provider interface; if no local model is configured/reachable, the app says so plainly and guides you into manual review entry — the same review screen, photo shown alongside — rather than inventing OCR results.
- **Provenance (FR-43):** people built from ingestion carry a note that they came from a reviewed handwritten extraction; low-confidence (< 0.80) extractions are marked `uncertain` so the existing badge/insight machinery keeps flagging them. Gotram names read from the page become gotra records; cross-gothram unions are tagged as bridges.
- **Review→graph correctness (FR-44):** `viewer/src/handwritten/reviewToGraph.ts` is a pure, unit-tested conversion: excluded people/relationships vanish cleanly, a child of two spouses attaches to that couple's union, a child with one recorded parent gets a single-parent union, duplicate spouse pairs collapse, and the result passes the graph integrity check. 21 new tests (139 total at this step).

## Step 2 — Demo video (`ec66c3e`)

[`demo/paramparai-demo.mp4`](../demo/paramparai-demo.mp4) — 77.5 s, 1280×720, ~1.9 MB, captions burned in ([SRT sidecar](../demo/paramparai-demo.srt), [poster](../demo/paramparai-demo-poster.jpg), [script/storyboard](../demo/DEMO-SCRIPT.md)).

Recorded headless (Chromium/playwright-core) driving the real built app: landing → sample notebook → "Watch Paramparai read it" → review (Shruthi's 62% reading confirmed) → "Build my tree" → typed *"How is Karthikeyan related to K. Devanathan?"* → *"…in Tamil, Karthikeyan's Thatha"* → Insights → end card. No TTS was available in the build environment, so it is a captioned video with a soft ambient pad; the captions double as the narration script. The README links it with the poster frame, and the landing card links out to the video on GitHub (external, no bundle cost). Phase 9 demo screenshots were committed alongside for a coherent `demo/` directory.

Recording the demo surfaced real friction, which Step 3 fixes: the person Details panel auto-opened behind Ask/Insights, the toolbar wrapped into a second row, and a dozen equal-weight buttons competed for attention.

## Step 3 — UI simplification (from demo friction)

- **Primary actions carry the weight:** the toolbar is now one row — **💬 Ask** (filled), **✨ Insights** (emphasized, review-count badge), **+ Add Person**, a quiet **↩ Undo** — instead of nine equal-weight buttons wrapping over the tree.
- **Progressive disclosure:** secondary actions moved under two accessible overflow menus (`viewer/src/OverflowMenu.tsx`, `aria-haspopup`/`aria-expanded`, `role="menu"`, Esc/outside-click to close):
  - **More ▾** — Connect People, How are they related?, Layout preset, Style…, Help.
  - **⬇ Export ▾** — Export updated JSON / PNG / JPEG / PDF, and Reset Layout. **Save** stays visible when a file is open, since it's the one export-adjacent action needed repeatedly. The old second export row is gone.
  - Alignment controls remain contextual: they appear only when 2+ nodes are selected, now with proper `aria-label`s.
- **Panel overlap fixed** (`viewer/src/panelState.ts`, unit-tested): one right-side overlay at a time — opening Ask closes Insights and vice versa. Details never renders behind either panel (the old 392 px shift-left hack is removed); the selection is preserved, so closing Ask reveals the details of the person the assistant just selected. Explicitly picking a person (clicking a node/edge, or a person in Insights) closes the overlay so Details is what you see next.
- Everything remains reachable, guided-tour targets (`data-tour`) and accessibility labels are preserved, and the toolbar is labelled (`role="toolbar"`).

## Verification

- 146 Vitest tests passing (extractor/review→graph, panel coordination, insight engine, command parser, kinship, sample validity, reducer, layout, relationship finder, validator).
- `npm run build` clean; lint 0 errors (1 pre-existing warning in `App.tsx`).
- GitHub Actions CI runs lint + test + build on push/PR; pushes to `main` auto-deploy to [myfamilytree-dusky.vercel.app](https://myfamilytree-dusky.vercel.app).

## Next

- Wire a real extractor: Tesseract.js in-browser OCR as the zero-install path, and/or an Ollama vision model (e.g. a Qwen-VL-class open-weights model) for users who run one locally — both already have provider slots and the review screen as their safety net.
- Multi-page notebooks and photo straightening/cropping before extraction.
- Phase 9 M2 (Ollama/WebLLM assistant adapter) shares the same local-model plumbing.
