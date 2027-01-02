# Paramparai / Vamsavali — My Family Tree

A personal, Gothram-aware family knowledge graph viewer for Tamil Nadu Hindu family lineages (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, and related branches).

The app carries two brand names for the same product, chosen to resonate locally rather than picking one name for everyone: **Paramparai** (Tamil for lineage/tradition) for Tamil-speaking users, and **Vamsavali** (the Sanskrit term for a genealogical record) for everyone else. The in-app header detects this from the browser's language setting and always shows a one-click toggle to switch, since locale detection is a heuristic, not a guarantee. See `viewer/src/branding.ts`.

Traditional Western genealogy tools don't model **Gothram inheritance**, **cross-branch marriage bridges**, or **oral-history confidence tracking** well. This project is a small, no-backend viewer for one family's own graph data, built interactively and visually around those concepts.

**Live demo:** [myfamilytree-dusky.vercel.app](https://myfamilytree-dusky.vercel.app) — click **Try sample tree** to explore a fictional 50-person, 4-generation family in one click, no file needed — or **📷 Have a handwritten tree?** to watch a fictional notebook page being read, reviewed, and built into a tree. A 60-second guided tour shows you the assistant, insights, and how to start your own tree.

## Demo video

[![Paramparai demo — notebook to living tree](demo/paramparai-demo-poster.jpg)](https://myfamilytree-dusky.vercel.app/demo/paramparai-demo.mp4)

**[▶ Watch the 78-second demo](https://myfamilytree-dusky.vercel.app/demo/paramparai-demo.mp4)** — plays in the browser (also via **▶ Watch the 78-second demo** on the [live app's landing page](https://myfamilytree-dusky.vercel.app), in an in-app player). A handwritten notebook page is read by Paramparai, checked in human review, built into an interactive tree, and then asked *"How is Karthikeyan related to K. Devanathan?"* → *"…in Tamil, Karthikeyan's Thatha"*, finishing on Insights. Captions are burned in ([SRT sidecar](demo/paramparai-demo.srt), WebVTT track in the in-app player); script/storyboard in [demo/DEMO-SCRIPT.md](demo/DEMO-SCRIPT.md). The video lives in this repo at `demo/paramparai-demo.mp4` and is served by the app from `viewer/public/demo/` (~2.8 MB, with original Indian instrumental music — tanpura drone + veena-style phrases, synthesised in-repo by `scripts/generate-demo-music.py`, royalty-free). Note: GitHub's blob page does not play MP4s, so always link the live-app URL above, not the GitHub file page.

See [`requirements/requirements_and_implementation_plan.md`](requirements/requirements_and_implementation_plan.md) for the full scoped-down plan, and the [`docs/`](docs) folder for a write-up of each phase as it was implemented.

## Project status

| Phase | Branch | Status |
| :--- | :--- | :--- |
| Phase 0 — Data reconciliation & validation | `phase-0-data-reconciliation` | See [docs/phase-0-data-reconciliation.md](docs/phase-0-data-reconciliation.md) |
| Phase 1 — Static viewer MVP | `phase-1-viewer-mvp` | See [docs/phase-1-viewer-mvp.md](docs/phase-1-viewer-mvp.md) |
| Phase 2 — Print/export polish | `phase-2-print-export` | See [docs/phase-2-print-export.md](docs/phase-2-print-export.md) |
| Phase 3 — Interactive tree builder | `phase-3-interactive-builder` | See [docs/phase-3-interactive-builder.md](docs/phase-3-interactive-builder.md) |
| Phase 4 — Richer schema & canvas editing | `phase-4-schema-canvas-export` | See [docs/phase-4-schema-canvas-export.md](docs/phase-4-schema-canvas-export.md) |
| Phase 5 — Canvas power-tools, relationship finder & onboarding | `phase-7-canvas-power-tools` | See [docs/phase-5-canvas-power-tools.md](docs/phase-5-canvas-power-tools.md) |
| Phase 6 — Handwritten/multi-format ingestion | *(built as Phase 10)* | See Phase 10 below |
| Phase 7 — Privacy & sharing, accounts | *(not built — architecture only)* | See requirements doc, Phase 7 |
| Phase 8 — Chat/voice assistant | *(superseded by Phase 9)* | See requirements doc, Phase 9 |
| Sample tree, tests & CI | `main` | Synthetic Raghavan sample family, 164 Vitest tests, GitHub Actions CI |
| Phase 9 — Agentic assistant & self-explanatory UX | `phase-9-agentic-assistant-ui` | See [docs/phase-9-agentic-assistant.md](docs/phase-9-agentic-assistant.md) |
| Phase 10 — Handwritten ingestion, demo video & UI simplification | `phase-10-handwritten-ingestion` | See [docs/phase-10-handwritten-ingestion.md](docs/phase-10-handwritten-ingestion.md) |
| Phase 11 — North-India coverage, gotra combobox, demo music | `phase-11-north-india-gotra` | See [docs/north-india-gotra-research.md](docs/north-india-gotra-research.md) |
| Phase 12 — UI expert review & professional redesign | `phase-12-ui-redesign` | See [docs/ui-expert-review.md](docs/ui-expert-review.md); before/after in `demo/` |
| Phase 13 — Launch readiness | `phase-13-launch-readiness` | Toasts, confirm-delete, focus-trapped modals, lazy ELK/export (initial JS −75%), SEO/OG/404/print; see [docs/launch-checklist.md](docs/launch-checklist.md) |
| Dual branding (Paramparai / Vamsavali) | `phase-8-dual-branding` | See [docs/dual-branding.md](docs/dual-branding.md) |

## Features

**Starting is obvious:** the landing page offers three numbered paths — 1 Start my own tree, 2 I have a handwritten tree (upload a photo), 3 Try the sample tree. Inside a tree, tap **✦ Ask** and just narrate, by typing or voice: “My father name is …”, “My mother is …”, “My grandfather is …” (click your own name first so “my” means you).


- **Professional redesign (Phase 12)** — design system in warm maroon/indigo/gold, hero landing (handwritten + sample first), app shell with top bar/search, collapsible filters, right inspector (bottom sheets on mobile), person cards. Review + before/after screenshots: [docs/ui-expert-review.md](docs/ui-expert-review.md), `demo/before-*.png`, `demo/after-*.png`.

- **📷 Have a handwritten tree?** — a notebook page becomes a living tree: extraction (sample data for the bundled fictional Devanathan page; your own photo via a local/open-weights provider — never uploaded, never faked) → **human review** of every person/relationship with confidence badges and include/exclude → "Build my tree". Low-confidence readings stay flagged `uncertain` until you verify them. See the [78-second demo video](https://myfamilytree-dusky.vercel.app/demo/paramparai-demo.mp4).
- **Try sample tree** — "The Raghavan family of Thanjavur — 4 generations (fictional demo)": 50 invented people across 3 gothrams with cross-gothram marriage bridges, loaded in one click.
- **Guided tour** — a skippable 60-second spotlight tour on first sample load: Ask → live relationship answer → Insights → start your own tree.
- **Assistant chat + voice** — type or speak commands ("add person Ravi", "X married Y", "how is X related to Y?"). Deterministic tool layer (`AGENT_TOOLS`) is the ground truth; an open-weights local LLM (Ollama/WebLLM, zero token cost) plugs into the same tools next — it never invents relationships.
- **Pan-India gotra handling** — gotra exogamy is strongest in North India, and surname ≠ gotra: optional surname/clan + mother's-gotra fields, South/North/Pan-India region profile, mother's-gotra (3/4-gotra rule) insight, and a searchable gotra combobox (~70 gotras incl. Agarwal/Jat community gotras; type "Bharadwaj", get Bharadwaja; custom entries allowed). Brand: **Paramparai** (Tamil) / **Vamsavali वंशावली** — आपके परिवार का वंश वृक्ष. Research: [docs/north-india-gotra-research.md](docs/north-india-gotra-research.md).
- **Insights** — discoveries first ("7 marriages bridge different gothrams"), then review items: orphans, unlinked parents/spouses, possible duplicates, gothram mismatches, uncertain nodes — each with a suggested next step.
- **Tamil kinship terms** — relationship answers include the Tamil term where determinable: "…grandparent — in Tamil, Aadhya's Thatha" (Appa/Amma, Periyappa/Chithappa/Athai, Mama, Anna/Akka, and more).
- **Undo** for every edit (click, chat, or voice), shareable `#person=<id>` links, PNG/JPEG/PDF/JSON export (under **⬇ Export ▾**; connect/layout/style/help live under **More ▾**, keeping Ask / Insights / Add Person front and centre).

## Development

```bash
cd viewer
npm install
npm run dev     # local dev server
npm test        # Vitest suite (164 tests)
npm run build   # typecheck + production build
npm run lint    # oxlint
```

GitHub Actions CI runs lint, tests, and build on every push and pull request.

## Privacy

This repo contains **no personal family data** — no names, photos, or scans. All of that lives in a local `Sampath_Family_Private/` folder that is explicitly gitignored and never pushed. The viewer app loads your family graph JSON entirely client-side via a file picker; the data never leaves your browser and is never bundled into the app or committed to git.

## Data format

The app reads a single JSON file following the `family-knowledge-graph/2` schema: a dictionary of `people` (keyed by id), a dictionary of `unions` (marriages, keyed by id), a `gotras` dictionary (canonical lineage definitions with name/Tamil label/color), a list of `trees` (one per gothram branch, pointing at root person ids), and an `edges` list (`spouse_of` / `child_of` relationships). See [docs/phase-0-data-reconciliation.md](docs/phase-0-data-reconciliation.md) for details and the validator that checks a file against this shape.

## Running the viewer locally

```bash
cd viewer
npm install
npm run dev
```

Then open the app in your browser and either try the sample tree, open your local (gitignored) data file, or start a new blank tree and build one from scratch. Use 💬 Ask to type or speak commands, ✨ Insights for discoveries and data-quality suggestions, or select any person for "+ Add Spouse / + Add Child / + Add Parents / Link to Existing Person" actions. Nothing is uploaded anywhere — the file is read (and, in Chrome/Edge, saved back) entirely in your browser. On browsers without the File System Access API, use "Export updated JSON" to download your edits instead.

## Deploying for others to try (e.g. cousins)

The app is 100% static (no backend) and is deployed on Vercel at [myfamilytree-dusky.vercel.app](https://myfamilytree-dusky.vercel.app); pushes to `main` auto-deploy. To deploy your own copy:

1. Go to [vercel.com](https://vercel.com) and sign in with your GitHub account (this requires your own GitHub authorization — not something that can be done on your behalf).
2. **Add New → Project**, import `vgsampathkumar/my_family_tree`.
3. Set **Root Directory** to `viewer` (Vercel will auto-detect the Vite build command/output).
4. Deploy. You'll get a URL like `my-family-tree.vercel.app`.
5. Share that URL with your cousins. Separately, send them your `family_knowledge_graph.json` file (email, Drive, WhatsApp, however you'd normally share a file) — they open it in the app via "Open family graph JSON…" (or the file picker fallback), can browse/search/edit, and export their changes back to you as JSON for you to review and merge.

Notes:
* The deployed URL itself will be **public** (Vercel's free tier has no password gate on production deployments) — but since the app ships with zero personal data baked in, the empty site is harmless to anyone who stumbles on the link. The actual family data only ever exists in whatever file you hand your cousins directly.
* Every cousin gets their own local copy once they open the file — there's no shared/live document, so conflicting edits from two cousins at once won't merge automatically. You'll need to reconcile exported JSONs by hand (or ask one person at a time) until Phase 7 (real sharing) is built.
* GitHub Pages is a free alternative if you'd rather not use a third-party host, but Pages for a *private* repo requires a paid GitHub plan to publish as a public site — Vercel/Netlify import directly from a private repo on their free tiers, which is why it's the simpler choice here.

## Validating your data

```bash
node scripts/validate-graph.mjs path/to/your/family_knowledge_graph.json
```

Reports duplicate IDs, dangling edge/union/gotra/tree references, and empty placeholder nodes without modifying the file.

## License

[MIT](LICENSE) © 2027 Sampath Kumar. (Chosen for portfolio openness — the owner can change this; sample families are fictional and no real family data is in this repo.)
