# Phase 9 — Agentic assistant & self-explanatory UX

Branch: `phase-9-agentic-assistant-ui` (merged to `main` 2027-01-01). Requirements: FR-23…FR-36 in [`requirements/requirements_and_implementation_plan.md`](../requirements/requirements_and_implementation_plan.md).

## Goal

Make the app intelligent and self-explanatory: insights while building the tree, a chat interface (typed + voice) for building the tree and asking relationship questions, and an open-weights LLM in the stack so there is no per-token cost. A new user should understand the app by exploring, without needing help text or info icons.

## Architecture — ground-truth rule

The LLM never invents relationships. Deterministic code is the ground truth; the LLM only translates natural language into tool calls and phrases the results.

- `viewer/src/agentTools.ts` — `AGENT_TOOLS` registry (`add_person`, `add_spouse`, `add_child`, `connect_spouses`, `connect_parent_child`, `find_relationship`, `search_people`, `get_insights`) with JSON-schema parameters. The rule-based parser calls these tools today; the M2 LLM will call the exact same tools.
- `viewer/src/relationshipFinder.ts` + `viewer/src/kinship.ts` — deterministic relationship paths and Tamil kinship terms (path + gender + seniority, English fallback, never guessed).
- `viewer/src/insightEngine.ts` — deterministic insight detection (see below).
- `viewer/src/commandParser.ts` — typed/voice command grammar routed through the existing `graphReducer` actions. Ambiguous names produce a clarification question, never a guess.
- `viewer/src/AssistantPanel.tsx` — chat UI with suggestion chips and voice input via the Web Speech API (locale-aware, listening state, graceful fallback where unsupported).

### LLM choice (M2, not yet built)

Open-weights only, zero token burn, family data stays on device:

1. **Ollama local** (Qwen/Llama 3–8B class) — recommended primary.
2. **WebLLM / Transformers.js in-browser** — fallback for users who won't install anything; first load downloads the model, so it must be opt-in with progress UI.
3. Cloud APIs rejected by default (cost + privacy).

The rule parser remains the always-available degradation path: deterministic commands work instantly with no model loaded.

## Milestone 1 — foundation (built)

- **Insight engine** (`insightEngine.ts`): orphans, named-but-unlinked parents/spouses, single-parent unions, possible duplicates (exact/alias/similar), gothram issues (unknown gothram, child ≠ parents, same-gothram marriage), uncertain/placeholder nodes. Sorted action/review/info, each with a suggested next step; dismissible Insights panel, toolbar count badge, click-to-select.
- **Chat assistant** (`AssistantPanel.tsx` + `commandParser.ts`): commands like "add person Ravi", "X married Y", "X is parent of Y", "how is X related to Y", "find …", "insights", "help".
- **Voice input**: 🎙 button, Web Speech API, Tamil (`ta-IN`) + English locales.
- **Self-explanatory UX**: landing three-card chooser (Try sample tree / Open your family file / Start from scratch) with outcome copy, teaching empty-canvas card, outcome-labelled toolbar (💬 Ask, ✨ Insights (n)), **Undo** with 50-snapshot history covering click, chat, and voice edits.

## New-user experience (FR-33…FR-36, built)

Designed from a new user's first minute: see it → ask it → discover something → want yours in it.

- **60-second guided tour** (`GuidedTour.tsx`, hand-rolled spotlight, no library): shown once on first sample load (localStorage), skippable/Esc. Spotlights Ask → auto-asks "How is Aadhya Raghavan related to Rajan Raghavan?" with the live answer → Insights → "Add your first person / Start my own tree" CTA.
- **Story-first sample**: "The Raghavan family of Thanjavur — 4 generations (fictional demo)" — 50 invented people, 3 gothrams, 7 cross-gothram marriage bridges. Zero real names; validator-clean.
- **Discoveries-first insights**: new `discovery` severity leads the panel ("N marriages bridge different gothrams", "4 generations in one connected tree"); same-gothram couples aggregated into one review card; toolbar badge counts only action/review items.
- **Tamil kinship terms** (`kinship.ts`): Appa/Amma, Thatha/Paatti, Kollu Thatha/Paatti, Anna/Akka/Thambi/Thangai, Periyappa/Chithappa/Athai, Mama/Periyamma/Chithi, Mamanar/Mamiyar, Marumagan/Marumagal, Magan/Magal, Peran/Pethi, Kanavan/Manaivi, Machaan/Anni, etc. Wired into chat answers ("…grandparent — in Tamil, Aadhya's Thatha") and the relationship finder.
- **Polish**: initial camera frames eldest generations at readable zoom; toolbar backdrop/max-width; details panel shifts left when chat/insights open; shareable `#person=<id>` hash link (reopening selects that person; full state sharing is a later phase).

## Verification

- 118 Vitest tests passing (insight engine, command parser, kinship, sample validity, reducer, layout, relationship finder, validator).
- `npm run build` clean; lint 0 errors (1 pre-existing warning).
- Sample dataset passes `scripts/validate-graph.mjs` with 0 errors / 0 warnings.
- GitHub Actions CI runs lint + test + build on push/PR.

## Next milestones

- **M2:** Ollama/WebLLM adapter + schema-validated tool-calling loop, model picker/status, voice-privacy disclosure.
- **M3:** proactive one-at-a-time suggestions, reviewed multi-step edit batches with single undo, opt-in spoken replies.
