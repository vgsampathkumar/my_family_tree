# Launch checklist — Paramparai / Vamsavali (Iteration 3, Phase 14 — final audit)

Status key: ✅ pass · ⚠️ partial/remaining · ❌ fail
Final audit 2027-01-01 (headless Chromium walkthrough of production build,
desktop 1440×900 + mobile 390×844, screenshots `demo/launch-01…05*.png`,
zero console errors/exceptions on landing, sample, handwritten).

## First-run / UX
| Item | Status | Notes |
|---|---|---|
| Landing explains value in 10s, one primary CTA | ✅ | Hero + handwritten primary, sample secondary |
| Sample tree without account/file | ✅ | Raghavan fictional family; deep link `?view=sample` |
| Handwritten demo without account | ✅ | Deep link `?view=handwritten` |
| Guided tour, skippable, progress shown | ✅ | Progress bars, ←/→ keys, Esc |
| Empty / loading states | ✅ | Empty canvas card, layout + lazy-chunk spinners |
| Toast feedback | ✅ | aria-live, exit animation (Phase 14) |
| Confirm before destructive delete | ✅ | ConfirmDialog + Undo toast |
| Form validation / bad-file errors | ✅ | Inline errors; friendly recoverable file errors |
| Micro-interactions + exit animations | ✅ | Modal/menu/toast/inspector entrances AND exits; reduced-motion respected |
| Dirty-state indicator | ✅ | "Unsaved changes" chip in top bar, clears on Save/JSON export; beforeunload guard |
| Mobile layout | ✅ | Bottom-sheet inspector, scrollable top-bar action row (audit fix) |

## Accessibility
| Item | Status | Notes |
|---|---|---|
| Modal role/aria-modal/label, focus trap, Esc, focus restore | ✅ | Shared `Modal`, all modals |
| Skip link | ✅ | Landing + workspace |
| Keyboard: tour, menus, comboboxes, pickers, search | ✅ | APG menu keys; combobox+listbox with aria-activedescendant in gotra picker, person pickers, top-bar search results (Phase 14) |
| aria-live for toasts/layout | ✅ | |
| Contrast | ✅ | Primary text/buttons AA; gold accents/large only |
| Full screen-reader canvas alternative | ⚠️ | Ask/insights/search give text paths; dedicated list view = future phase |

## Performance (Lighthouse-style, production build)
| Item | Status | Notes |
|---|---|---|
| Landing initial JS | ✅ | ≈354 kB raw / ≈107 kB gzip (app 131 kB + react vendor 224 kB) + 24 kB CSS (5.9 kB gzip) |
| Canvas code-split | ✅ | React Flow (244 kB) + CanvasView lazy — only when a tree opens (Phase 14) |
| ELK worker | ✅ | Layout in Web Worker (elk-api 4.4 kB + worker asset), main-thread fallback (Phase 14) |
| Export/handwritten lazy | ✅ | jsPDF/html-to-image/handwritten on demand |
| Large-tree rendering | ✅ | memo(PersonNode), onlyRenderVisibleElements |

## SEO / sharing / platform
| Item | Status | Notes |
|---|---|---|
| Title/description/canonical/theme-color | ✅ | Verified in built index.html |
| OG + Twitter cards, 1200×630 image | ✅ | og-image.png verified size; live preview verify post-deploy |
| Prerendered hero text | ✅ | Indexable + faster LCP |
| Favicon + apple-touch-icon + manifest | ✅ | 180×180 PNG, icon-192/512, site.webmanifest (Phase 14) |
| 404 / robots / sitemap | ✅ | Present in build; verify Vercel serves 404 post-deploy |
| Print styles | ⚠️ | Chrome hidden, landscape; PDF/PNG export is the reliable print path |
| LICENSE | ✅ | MIT © Sampath Kumar — owner can change (Phase 14) |

## Quality gates
| Item | Status | Notes |
|---|---|---|
| Tests | ✅ | 164/164 Vitest (incl. graph-link validation) |
| Build / lint | ✅ | tsc + vite clean; lint 0 errors, 2 pre-existing warnings |
| CI on push | ✅ | GitHub Actions lint/test/build |
| Graph-link validation | ✅ | Dangling/self/duplicate/cycle detection, load warning, reducer guards (Phase 14) |
| Privacy: no upload, sample fictional | ✅ | Local-only; open-weights path |
| Demo video with audible music | ✅ | 77.5s, −15 dB mean |
| Fresh-eyes walkthrough | ✅ | `demo/launch-*.png`, no console errors |

## True remaining before public launch announcement
1. **Real-data laptop verification** — Claude Code prompt 01 on Sampath's
   laptop (`C:\sampath\family_tree`): 706-person file loads/validates,
   insights sanity, screenshots from sample data only.
2. Post-deploy spot-check on live URL: 404 page + OG preview card.
3. Optional/future: screen-reader list view, README screenshot refresh.
