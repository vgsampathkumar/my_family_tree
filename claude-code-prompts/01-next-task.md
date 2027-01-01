# Claude Code Prompt 01 — Verify real-data load + capture portfolio screenshots (laptop only)

**Why this is a laptop task:** it uses Sampath's private `family_knowledge_graph.json` (706 people) which must never leave his machine, and it produces screenshots. Everything else in the current plan is done by Sundu directly.

**When to run:** after Sundu's sample-dataset change is pulled (so screenshots can use sample data), or immediately for the verification half alone.

---

Paste this into Claude Code in `C:\sampath\claude\knowledge_graph`:

```
Read PROGRESS.md first for context. Two jobs, in order:

1. VERIFY REAL DATA (private, local only):
   - Run: node scripts/validate-graph.mjs <path to Sampath_Family_Private/family_knowledge_graph.json>
     Report error/warning counts. Do not print any person names.
   - cd viewer && npm install && npm run dev, open the app, load the real
     family_knowledge_graph.json via the file picker. Confirm: layout completes,
     search finds a person, relationship finder returns a sensible result for two
     people I name, PNG export downloads. Report pass/fail per item and layout time.
   - Do NOT commit, upload, or screenshot any real family data.

2. SCREENSHOTS (sample data only):
   - Reload the app and click "Try sample tree" (synthetic data).
   - Capture: (a) full canvas with sample tree, (b) details panel open on a person,
     (c) relationship finder result, (d) Paramparai brand header after toggling.
   - Save as docs/screenshots/canvas.png, details.png, relationship.png, branding.png
     (max width 1600px). Confirm no real names appear in any image.
   - Update README.md to embed canvas.png near the top. Do not push; show me
     git status and the diff summary, and append a dated line to PROGRESS.md
     session log describing what was verified.
```

**Acceptance criteria:**
- Validator: 0 errors on real data (2 known placeholder warnings OK).
- Real-data load/search/relationship/export all pass; layout time reported.
- 4 screenshots committed-ready under `docs/screenshots/`, sample data only.
- PROGRESS.md session log updated; nothing pushed without Sampath's review.
