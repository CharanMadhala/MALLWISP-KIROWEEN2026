# 0009 - Design lock

- **Date:** 30 November 2026
- **Status:** Accepted. Roadmap task I-01 (website design lock) is complete.
- **Approved by:** the owner's teammate (design reviewer), who reviewed every preview and the palette and said "lock them as they are now and consider them for implementation".

## What is locked

| Area | Where | Decisions |
|---|---|---|
| Page frame | `design/wireframes/layout-frame.html` | 0003 |
| Screens 1 to 5 and 7 to 12 (all previews) | `design/previews/01` to `12` | 0004, 0005, 0006, 0008 |
| Shared components, logo (Bix-face brand mark plus "MallWisp" wordmark) and app shell | `design/previews/components.html` | 0004, 0008 |
| Palette, including the midnight (`night-*`), map and store-category tokens, with contrast checks | `design/previews/palette.html`, `design-system.md` section 4, `design-system-screens.md` section 4 | this record |
| Screen inventory, navigation map, component inventory | `design/wireframes/screen-inventory.md` | this record |
| Small layout choices | hairline borders on the column edges above 1180px; full step names above 900px and "Step n of 7" below; up to 4 product tiles per row on wide screens; 360px navigation panel beside the map on wide screens and a bottom panel on phones | this record |

The previews are the visual target the real website rebuilds in `src/` (copy, never link; decision 0007).

## What is not open any more

- The palette is no longer a proposal.
- Navigation option B (light map + dark panel) is closed (decision 0008).
- Nothing in the design is left undecided for Initial Mode.

## Rule for future design changes

**Any further design change is made in Final Mode**, after the whole application is built and verified working, as separate refinement sprints (roadmap F-01 onward). A change before then needs an explicit owner request, a design option shown in the previews, owner approval and a new decision record. Initial Mode implements the locked design as it stands.

## Outstanding implementation considerations

Listed in `design/wireframes/screen-inventory.md` section 7 (for example the `#CFC6B8` grey becomes a named token in I-02; Bix art arrives in I-14; the 3D map in I-05).

Updated: `.kiro/steering/design-system.md`, `design-system-components.md`, `design-system-screens.md`, `web-architect.md`, `product.md`; `design/previews/` (palette and index wording); `design/wireframes/screen-inventory.md`; `docs/roadmap.md`; `docs/kiro-setup-overview.txt`; `raw_references/2026-11-30_handover.md` (status line).
