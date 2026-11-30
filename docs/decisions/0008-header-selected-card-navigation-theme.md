# 0008 - Header bar colour, selected card colour, Navigation theme

- **Date:** 30 November 2026
- **Status:** Accepted (owner choices from the design options in `design/previews/`)
- **Supersedes:** the "Navigation theme" open point in decision 0004 (option B is closed).

## Header bar (app shell)

| Item | Decision |
|---|---|
| Colour | **Night** (`night`, `#1B1533`) on the light content screens: 2 Assistant, 3 Editable list, 4 Discovery, 7 Start point, 8 Route summary, 11 Store arrival. |
| Unchanged | Screens 1 Welcome, 5 Planning, 9 Navigation and 12 Completion keep the white header, as the owner asked. |
| Night variant details | `night-text` for the brand, steps and compact label; `night-text-muted` for upcoming steps; `primary` check marks; current step as a `primary` pill with ink text; 2px `night-line` bottom border; a 2px `night-line` ring around the brand-mark press base (the ink base would disappear on night); Start over stays a light ghost button with a `night-line` outline; hover on completed steps uses `night-raised`; focus ring `primary`. |
| Contrast | Checked: text 15.6:1, muted steps 10.0:1, pill text 8.7:1, pill against bar 8.0:1. |
| Rejected | White (kept only for the four screens above), paper, lilac soft, primary lilac, Bix violet. |

## Selected card (the "Running shoes" card)

The current **lilac** (`primary-soft`, `#E6DEFF`) with the ink outline stays. Rejected after side-by-side review: `#1B1533`, `#2B1F47`, `#0B0816`, `#8C7AAA`, `#F4F0FF` and `#C9BEEA` as selected-card fills. Because lilac stays, it is **not** removed from the palette (it also fills badges, notices, tiles and chip selections).

## Screen 9 Navigation

**Option A, dark map + light instruction panel, is final.** Option B (light map + dark panel) is closed and removed from `09-navigate.html` and the preview stylesheet. This replaces the earlier plan to decide in the final pass.

## Notes

- Implementation: build the header as one shared component with a `night` variant chosen per screen (see `design/wireframes/screen-inventory.md` section 7).
- The side-by-side colour switchers used for this review were removed from the previews once the choices were made. The preview toolbar keeps the generic `data-options` and `data-axes` mechanisms for future reviews.

Updated: `design/previews/` (02, 03, 04, 07, 08, 09, 11, `components.html`, `assets/mallwisp.css`); `.kiro/steering/design-system.md`, `design-system-components.md`, `design-system-screens.md`; `design/wireframes/screen-inventory.md`.
