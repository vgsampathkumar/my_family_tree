# Launch checklist — Paramparai / Vamsavali (Iteration 2, Phase 13)

Status key: ✅ pass · ⚠️ partial/remaining · ❌ fail

## First-run / UX
| Item | Status | Notes |
|---|---|---|
| Landing explains value in 10s, one primary CTA | ✅ | Hero + handwritten primary, sample secondary (Phase 12) |
| Sample tree without account/file | ✅ | Raghavan fictional family |
| Guided tour, skippable, progress shown | ✅ | Progress bars, ←/→ keys, Esc, autofocus Next (Phase 13) |
| Empty states (no tree / no insights / no search match) | ✅ | Empty canvas card, insights empty state |
| Loading states | ✅ | Spinner for layout + lazy handwritten chunk |
| Toast feedback (save/export/undo/add/delete/reset) | ✅ | ToastRegion aria-live, Phase 13 |
| Confirm before destructive delete | ✅ | ConfirmDialog + Undo toast, Phase 13 |
| Form validation messages | ✅ | Person form inline errors, aria-invalid/describedby |
| Bad-file error is friendly + recoverable | ✅ | Distinct invalid-JSON vs wrong-schema messages, dismiss |
| Unsupported browser guidance | ✅ | File System Access note; noscript message; ErrorBoundary |
| Micro-interactions/transitions | ✅ | Modal/inspector/menu/chat/toast entrances, button press, backdrop fade; reduced-motion respected incl. fitView |
| Exit animations | ⚠️ | Entrances only; exits unmount instantly — next iteration |

## Accessibility
| Item | Status | Notes |
|---|---|---|
| Modal role/aria-modal/label, focus trap, Esc, focus restore | ✅ | Shared `Modal` in `ui.tsx`, all 5 modals |
| Skip link | ✅ | Landing + workspace |
| Keyboard: tour arrows, combobox, menus | ✅ | Gotra combobox + tour; canvas keyboard via React Flow |
| aria-live for toasts/layout | ✅ | |
| Contrast (maroon/gold on paper) | ✅ | Primary text/buttons AA; gold used for accents/large only |
| Full screen-reader canvas alternative | ⚠️ | Tree is visual; Ask/insights/search provide text paths. Dedicated list view = future |

## Performance
| Item | Status | Notes |
|---|---|---|
| Initial JS | ✅ | 2,498 kB → ~591 kB total initial (123 kB app + react/xyflow vendor chunks); gzip ~189 kB |
| ELK lazy | ✅ | 1,465 kB chunk only on first layout |
| Export libs lazy | ✅ | jsPDF/html-to-image dynamic import |
| Handwritten lazy | ✅ | 28.6 kB on demand |
| Large-tree rendering | ✅ | memo(PersonNode), onlyRenderVisibleElements |
| Landing without canvas code | ⚠️ | ReactFlow still in initial bundle; CanvasView split is next big win (~140 kB gzip target) |
| ELK in worker | ⚠️ | Main-thread layout; fine ≤~700 people, worker evaluation pending |

## SEO / sharing / platform
| Item | Status | Notes |
|---|---|---|
| Title/description/canonical/theme-color | ✅ | |
| OG + Twitter cards, 1200×630 image | ✅ | og-image.png from redesigned landing |
| Prerendered hero text in #root | ✅ | Indexable + faster LCP |
| Favicon branded (not Vite stock) | ✅ | Tree mark SVG |
| apple-touch-icon / webmanifest | ⚠️ | SVG only; add PNG 180×180 next |
| 404 page | ✅ | public/404.html, noindex; verify Vercel serves it post-deploy |
| robots.txt + sitemap.xml | ✅ | |
| Print styles | ⚠️ | Chrome hidden, @page landscape, color-adjust exact; wide trees still clip — PDF/PNG export is the reliable print path |
| LICENSE file | ❌ | Still missing — owner decision (MIT recommended for portfolio) |

## Quality gates
| Item | Status | Notes |
|---|---|---|
| Tests | ✅ | 154/154 Vitest |
| Build | ✅ | tsc + vite clean |
| Lint | ✅ | 0 errors, 2 warnings (pre-existing set-state-in-effect; ui.tsx fast-refresh) |
| CI on push | ✅ | GitHub Actions lint/test/build |
| Privacy: no upload, sample fictional | ✅ | Local-only processing, open-weights path |
| Real-data verification (706 people) | ⚠️ | Laptop Claude Code prompt 01, awaiting Sampath run |
| Demo video with audible music | ✅ | 77.5s, −15 dB mean |

## Remaining before public launch announcement
1. LICENSE decision + file.
2. CanvasView code-split (landing perf) + ELK worker evaluation.
3. apple-touch-icon; verify 404 + OG preview on live URL after deploy.
4. Exit animations; screen-reader list view.
5. Real-data laptop verification; README screenshots refresh with Phase 12/13 UI.
6. Accessibility audit P0/P1 remainder: keyboard person pickers + search results list, combobox/menu ARIA patterns, panel Escape/focus, tour trap/replay, chat live region, dirty-state chip + discard confirms, graph-link validation (duplicate/cycle), picker/search zero-states. (Fixed post-audit: schema validation, layout catch+sequence, modal mount-once trap, Cancel focus, beforeunload, contrast tokens, dim opacity.)
