# Paramparai / Vamsavali — My Family Tree

A personal, Gothram-aware family knowledge graph viewer for Tamil Nadu Hindu family lineages (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, and related branches).

The app carries two brand names for the same product, chosen to resonate locally rather than picking one name for everyone: **Paramparai** (Tamil for lineage/tradition) for Tamil-speaking users, and **Vamsavali** (the Sanskrit term for a genealogical record) for everyone else. The in-app header detects this from the browser's language setting and always shows a one-click toggle to switch, since locale detection is a heuristic, not a guarantee. See `viewer/src/branding.ts`.

Traditional Western genealogy tools don't model **Gothram inheritance**, **cross-branch marriage bridges**, or **oral-history confidence tracking** well. This project is a small, no-backend viewer for one family's own graph data, built interactively and visually around those concepts.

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
| Phase 6 — Handwritten/multi-format ingestion | *(not built — architecture only)* | See requirements doc, Phase 6 |
| Phase 7 — Privacy & sharing, accounts | *(not built — architecture only)* | See requirements doc, Phase 7 |
| Phase 8 — Chat/voice assistant | *(not built — architecture only)* | See requirements doc, Phase 8 |
| Dual branding (Paramparai / Vamsavali) | `phase-8-dual-branding` | See [docs/dual-branding.md](docs/dual-branding.md) |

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

Then open the app in your browser and either open your local (gitignored) data file, or start a new blank tree and build one from scratch — click "? Help" at any time for a walkthrough of "+ Add Person", "+ Connect People", layout presets, canvas styling, and the relationship finder, or select any person for "+ Add Spouse / + Add Child / + Add Parents / Link to Existing Person" actions. Nothing is uploaded anywhere — the file is read (and, in Chrome/Edge, saved back) entirely in your browser. On browsers without the File System Access API, use "Export updated JSON" to download your edits instead.

## Deploying for others to try (e.g. cousins)

The app is 100% static (no backend), so any free static host works. The quickest path is Vercel:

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
