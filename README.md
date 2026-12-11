# My Family Tree

A personal, Gothram-aware family knowledge graph viewer for Tamil Nadu Hindu family lineages (Srivatsa, Haridasa, Moungalya, Kausika/Yagapuram, Bharadwaja, and related branches).

Traditional Western genealogy tools don't model **Gothram inheritance**, **cross-branch marriage bridges**, or **oral-history confidence tracking** well. This project is a small, no-backend viewer for one family's own graph data, built interactively and visually around those concepts.

See [`requirements/requirements_and_implementation_plan.md`](requirements/requirements_and_implementation_plan.md) for the full scoped-down plan, and the [`docs/`](docs) folder for a write-up of each phase as it was implemented.

## Project status

| Phase | Branch | Status |
| :--- | :--- | :--- |
| Phase 0 — Data reconciliation & validation | `phase-0-data-reconciliation` | See [docs/phase-0-data-reconciliation.md](docs/phase-0-data-reconciliation.md) |
| Phase 1 — Static viewer MVP | `phase-1-viewer-mvp` | See [docs/phase-1-viewer-mvp.md](docs/phase-1-viewer-mvp.md) |
| Phase 2 — Print/export polish | `phase-2-print-export` | See [docs/phase-2-print-export.md](docs/phase-2-print-export.md) |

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

Then open the app in your browser and use **Load family graph JSON** to pick your local (gitignored) data file. Nothing is uploaded anywhere — the file is read and parsed in-browser.

## Validating your data

```bash
node scripts/validate-graph.mjs path/to/your/family_knowledge_graph.json
```

Reports duplicate IDs, dangling edge/union/gotra/tree references, and empty placeholder nodes without modifying the file.
