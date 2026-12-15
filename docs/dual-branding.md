# Dual Branding — Paramparai / Vamsavali

**Branch:** `phase-8-dual-branding`
**Goal:** Market the same app under two names chosen to resonate with two different audiences — **Paramparai** (Tamil for lineage/tradition) for Tamil Nadu / Tamil-speaking users, and **Vamsavali** (the Sanskrit term for a genealogical record) for everyone else — rather than picking one name that only half the audience will recognize or feel is "for them."

## Approach

`viewer/src/branding.ts` exports a `useBrand()` hook:
- Detects a default via `navigator.languages`/`navigator.language` — if any reported language starts with `ta` (Tamil's ISO 639-1 code, covers `ta`, `ta-IN`, `ta-LK`, etc.), the default is **Paramparai**; otherwise **Vamsavali**.
- The choice is persisted in `localStorage`, and a visible toggle (`BrandHeader.tsx`) always lets the user override it — browser language is a reasonable proxy for "who is this person" but not a guarantee (e.g. a Tamil Nadu user whose OS is set to English), so the override is a first-class control, not a hidden setting.
- Sets `document.title` to match, so the browser tab reflects the active brand too.

`BrandHeader` renders as a thin top banner above the app, present on the landing screen, the loading screen, and the main editor — implemented by wrapping all three of `App.tsx`'s return branches in a shared `flexDirection: column` layout (banner + content), rather than only showing it in one place.

Each brand gets its own one-line tagline for a bit of local flavor: Paramparai shows "உங்கள் குடும்ப மரம்" (Tamil for "your family tree"); Vamsavali shows "Your family's genealogical record" in English.

## Deliberately out of scope

Real IP-based or GPS geolocation (actually knowing someone is in Tamil Nadu, as opposed to guessing from browser language) would need a backend call or a permission-gated browser API, which breaks the project's no-backend, $0/month constraint for a purely cosmetic feature — browser-language detection plus a manual override gets most of the benefit at zero infrastructure cost.

The GitHub repository name and deployed Vercel URL were explicitly **not** renamed, to avoid breaking the already-deployed link and existing clone URLs — this is in-app branding only.

## Verification performed

Exercised manually in a real browser (Chrome, via browser automation):
* Confirmed the default (non-Tamil browser locale) shows **Vamsavali**, with the correct tagline and tab title.
* Clicked the toggle and confirmed it switches to **Paramparai**, Tamil tagline renders correctly, and the tab title updates.
* Reloaded the page and confirmed the override choice persists (via `localStorage`), rather than reverting to the locale-detected default.
* Confirmed the brand header renders consistently across all three app states: the file-loader landing screen, the "laying out…" loading screen, and the main editor view.
* `npx tsc --noEmit` and `npm run build` clean.
