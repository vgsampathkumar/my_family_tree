# Paramparai / Vamsavali — Demo (Phase 9 Milestone 1)

Built from branch `phase-9-agentic-assistant-ui`, served locally from `viewer/dist`, screenshots captured headless at 1600×1000.

## Screenshots
1. `01-landing.png` — Landing: "Your family, one connected tree", three cards (See it in action / Try sample tree, Open your family file, Start from scratch), Paramparai/Vamsavali brand toggle.
2. `02-sample-tree.png` — Sample tree loaded: fictional 50-person, 3-gothram (Bharadwaja blue / Kashyapa green / Gautama orange) family, red dashed cross-gothram marriage bridges, ❓ uncertain badges, toolbar with 💬 Ask, ✨ Insights (13), ↩ Undo, exports (JSON/PNG/JPEG/PDF), search + gothram filter.
3. `03-insights-panel.png` — Insights panel: "13 insights: 10 to review, 3 for information." Cards flag same-gothram marriages with explanation and suggested next step; each dismissible.
4. `04-assistant-chat.png` — Assistant chat: asked "How is Aadhya Sample related to Rajan Sample?" → "Rajan Sample is Aadhya Sample's grandparent. Path: Aadhya Sample is the child of Anitha Sample; Anitha Sample is the child of Rajan Sample." Suggestion chips, 🎙 voice button, Send. Person details panel also visible.

## Verified live
- Build succeeds (`npm run build`, only pre-existing chunk-size/module-directive warnings).
- Landing → sample tree → insights → assistant flow works end-to-end.
- Relationship answer is deterministic with path explanation.

## Observations for polish
- Tree initially renders very zoomed-out (50 people); node text tiny until zoom.
- Toolbar second row (Undo/exports) overlaps top tree nodes slightly.
- Asking a relationship question also opens the person details panel, which overlaps the chat panel area.
- Insights on sample data are dominated by same-gothram marriage flags (10 review) — sample data may want fewer, or insight ranking should diversify.

## Demo video (Phase 10, Step 2)

`paramparai-demo.mp4` — 77.5s, 1280×720, ~1.9 MB, captions burned in
(`paramparai-demo.srt` sidecar, `paramparai-demo-poster.jpg` poster).
Notebook → Paramparai reads it → human review → tree builds → typed relationship
question → "Karthikeyan's Thatha" → Insights. Recorded headless from the real built
app; script/storyboard and production notes in `DEMO-SCRIPT.md`.
