# UI Expert Review — Paramparai / Vamsavali

_Review date: 2027-01-01. Reviewer role: UI/UX expert pass requested by Sampath:
"it has got everything but its not organized intuitively … not looking like a
professional application." Method: heuristic review (Nielsen) + visual audit of
the live build (screenshots in `demo/before-*.png`), code audit of styling
architecture. This doc is the diagnosis; the redesign that follows it is
Phase 12 (see PROGRESS.md)._

## Verdict in one line

The product is functionally rich and conceptually differentiated, but the
interface reads as a developer tool: no design system, no app shell, equal-weight
everything, and emoji doing the job of an icon language. The fix is not more
features — it is hierarchy, consistency, and a calm professional surface that
lets the family tree itself be the colourful thing on screen.

## Evidence snapshot (before)

- **No design system.** `viewer/src/index.css` and `App.css` are still the
  untouched Vite scaffold (purple `--accent:#aa3bff`, `#root{width:1126px;
  text-align:center; border-inline:…}`, `.hero/.counter/#next-steps` rules for a
  page that no longer exists). Almost all real styling is ad-hoc inline styles:
  ~55 distinct hard-coded hex colours, font sizes scattered across
  11/12/13/14/15/16/17/28px with no scale, radii 4/6/8/9/10/12/14/999 used
  interchangeably, and at least four competing "primary" greens/purples.
- **The scaffold CSS actively harms the app:** the whole app is squeezed into a
  centred 1126px column with side borders on wide screens, and inherited
  `text-align:center` centres sidebar labels and form text that should be
  left-aligned (visible in `before-02-sample-tree.png`: "Search", "Region
  profile" centred over left-aligned inputs).
- **Landing has no hierarchy.** Four equal cards, four emoji, three outlined
  buttons and one filled button compete; the two actions a new user should take
  (handwritten notebook, sample tree) are visually indistinguishable from
  "open a JSON file". Headline is an `<h2>` at body scale; ~60% of the viewport
  is empty white; nothing shows the product. A first-time cousin cannot tell in
  5 seconds what to click or why this is different from Ancestry.
- **No app shell.** In the tree view a thin brand strip, a plain 220px sidebar
  and a floating toolbar pill overlap the canvas and cover the eldest
  generation — the most important nodes. Search lives in the sidebar while
  Ask/Insights/Add float over the tree; there is no tree title, no people count,
  no persistent place for identity/context. Zoom controls and a large grey
  minimap sit wherever React Flow defaults put them.
- **Panels are three different products.** Details is a full-height right rail;
  Assistant is a floating bottom-right card; Insights is another floating card;
  modals use a fourth style. Headers, close buttons (× vs ✕), padding and radii
  differ per panel. On mobile none of them become sheets; fixed 340–392px widths
  overflow small screens.
- **Canvas nodes are data chips, not people.** Name + gotra in a bordered box,
  emoji badges (❓🪔), saturated gotra border colours at full strength on every
  node. At fit-zoom the tree is a mosaic of coloured rectangles; nothing
  signals generation, seniority, or "this is a person".
- **Emoji as iconography** (🌳📂📷✏️💬✨🎙) renders differently per OS, cannot be
  coloured to the palette, and reads consumer-casual rather than trustworthy —
  a real cost for a product asking families to trust it with lineage data.
- **Accessibility gaps:** many 11–12px labels in #777–#999 on white (below WCAG
  AA), no visible focus system (default outlines only, suppressed in places),
  click targets under 32px, colour-only gotra encoding, `title`-only hints.

## Heuristic findings, prioritised

### P0 — blocks "professional" perception

1. **Visual hierarchy / IA.** One primary action per surface. Landing: hero
   with handwritten + sample as primary CTAs; open-file/start-from-scratch as
   quiet secondary paths. Tree view: a real top bar (brand · tree title ·
   search · Ask · Insights · Add · Export · More), collapsible left panel for
   filters, right inspector for person/assistant/insights. Nothing floats over
   the eldest generation.
2. **Design tokens.** One palette (warm Indian heritage, restrained: deep
   maroon primary, indigo secondary, gold accent, warm paper neutrals), one
   spacing scale (4/8/12/16/24/32), one radius scale, one shadow scale, one
   type scale with a serif display face for headings (heritage) + sans for UI.
   Delete the Vite scaffold CSS.
3. **Consistent components.** Buttons (primary/secondary/quiet/danger), chips,
   badges, inputs, menus, panels, modals — same height, radius, focus ring
   everywhere, including components not individually restyled (global element
   styles as the safety net).

### P1 — intuitiveness

4. **Show, don't tell, on landing.** A small visual of a tree + notebook →
   tree transformation beside the headline; trust line ("nothing is uploaded")
   as a designed element, not a sentence in a paragraph; feature proof points
   (gothram bridges, Tamil kinship, discoveries) as a quiet strip.
5. **Person cards.** Initials avatar, name hierarchy, gotra as a tinted chip,
   deceased/uncertain as text badges, gotra colour as a restrained accent —
   the tree should read as people first, categories second.
6. **Panel system.** One right inspector with shared header/close/scroll
   behaviour; on mobile panels become bottom sheets; left filters collapse to
   a toggle (and a sheet on mobile) so the canvas owns small screens.
7. **Canvas chrome.** Zoom bottom-left as a designed control cluster, minimap
   small and styled (hidden on mobile), warm paper canvas with subtle dot grid,
   empty state as a designed card with one CTA.

### P2 — polish & trust

8. **Icon language.** Replace emoji in chrome with simple inline SVG/text
   glyphs in palette colours; keep emoji only where it is content, not UI.
9. **Accessibility.** AA contrast for text, 36px+ targets, visible gold focus
   rings, `aria-pressed`/labels preserved from previous phases, reduced-motion
   respect.
10. **Microcopy consistency.** "Gothram / Gotra" everywhere (not alternating),
    sentence-case buttons, relationship answers always carry a plain label
    (e.g. "first cousins") before the path — fixed alongside this pass.

## What NOT to change

- Feature set and information architecture of the data (gotra model, region
  profiles, review-before-build, deterministic assistant). The problem was
  never capability.
- Dual branding Paramparai/Vamsavali and the one-click toggle.
- Privacy posture: no external fonts/CDN assets (system font stacks only), no
  uploads — the redesign must not introduce network dependencies.
- Guided-tour targets, aria labels and button names that tests/demo rely on,
  unless updated everywhere consistently.

## Redesign specification (implemented in Phase 12)

- **Tokens** in `viewer/src/index.css`: colour, type, spacing, radius, shadow,
  focus ring; component classes (`.btn`, `.chip`, `.badge`, `.panel`,
  `.topbar`, `.sidebar`, `.inspector`, `.landing-*`, `.person-card`, …);
  responsive breakpoints at 1024/860/640px; panels-as-sheets on mobile.
- **Landing hero:** two-column (copy + CTAs | product visual), primary CTAs =
  handwritten + sample, secondary = open file / start blank, demo-video link,
  trust + proof strip.
- **App shell:** top bar with brand mark, tree title + count, search, actions;
  collapsible left filter panel; right inspector; bottom-left zoom; styled
  minimap.
- **Before/after screenshots** in `demo/before-*.png` / `demo/after-*.png`.
