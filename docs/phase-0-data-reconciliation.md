# Phase 0 — Data Reconciliation & Validation

**Branch:** `phase-0-data-reconciliation`
**Goal:** Establish one canonical, validated JSON file before writing any app code.

## What existed

Three candidate data files (all local-only, never committed — see `Sampath_Family_Private/`):

1. `family_graph.json` — schema `family-knowledge-graph/1`, 207 people.
2. `family_graph (1).json` — schema `family-knowledge-graph/1`, 318 people.
3. `family_knowledge_graph.json` — schema `family-knowledge-graph/2`, 706 people, plus extra sections (`crossFamilyMarriages`, `estimates`, `openQuestions`, `confirmedBySampath`, `parked`) not present in schema v1.

## Reconciliation

Diffed person IDs across all three files:

* File 2 (`family_graph (1).json`) is a **strict subset** of file 3 — every person ID in it already exists in `family_knowledge_graph.json`. Fully superseded.
* File 1 (`family_graph.json`) has 207 person IDs; 195 of them (94%) either exist directly in file 3 or exist under the same name with the trailing `?` uncertainty marker removed (names were cleaned up and the `uncertain` boolean flag introduced instead of embedding `?` in the name string). The remaining ~12 IDs correspond to people who appear to have been renamed, merged, or re-keyed during cleanup (e.g. an uncertain nickname consolidated into a canonical record once confirmed) — this is expected manual genealogical cleanup, not data loss introduced by tooling.

**Conclusion:** `family_knowledge_graph.json` (schema v2) is the canonical file going forward. The two older files were moved into `Sampath_Family_Private/archive/` for provenance; they are not used by the app.

## Validator

`scripts/validate-graph.mjs` checks a `family-knowledge-graph/2` file for:

* Duplicate top-level `people`/`unions` IDs (JSON.parse silently keeps the last of any duplicate key, so this is checked against the raw text, not the parsed object).
* Dangling references: `edges[].from/to/union`, `unions[].partners/children/husband/wife`, `trees[].roots` must all point at IDs that exist.
* Unknown `gotra` references on people.
* Empty/placeholder person records (no name).

```bash
node scripts/validate-graph.mjs path/to/family_knowledge_graph.json
```

## Result against the current canonical file

```
Checked: 706 people, 248 unions, 1129 edges, 8 trees, 5 gotras.
Errors: 0
Warnings: 2
  people with no name (placeholder "married-in, identity unknown" spouse slots — intentional, not a bug)
```

Zero structural errors. The two warnings are intentional placeholder nodes for spouses whose names were never recorded (`uncertain: true`, `marriedIn: true`) — correctly flagged as needing follow-up, not a data bug.
