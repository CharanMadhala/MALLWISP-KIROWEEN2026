---
inclusion: auto
name: design-system-components
description: Detailed MallWisp UI component specifications derived from the Plinth system: buttons, inputs, cards, checkbox, radio, switch, tabs, press tiles, badges, tooltip, loader, plus MallWisp-specific components and all component states. Use when building, changing or reviewing any UI component or shared style.
---

# Design System: Component Specifications

Companion to `design-system.md` (tokens, press motif, typography). Source: `raw_references/website_design/` (`root/DESIGN.md`, `css/system.css`, `components/`, `html/`). Colour tokens below use semantic names; the MallWisp palette replaces Plinth's coral with `primary` and `primary-soft` (approved at the design lock). Shared components live in `src/ui/`; screen-specific parts stay in their feature.

## 1. Anatomy of a pressable component

```
.component            -> ink base layer (#111), same radius as the face, isolation: isolate
  .component__face    -> face: surface-face background, 2px ink border, radius 12px,
                         transform translateY(-4px), transition transform 120ms + colour 180ms
:hover   face -> translateY(-6px)
:active  face -> translateY(0)
:focus-visible -> outline 3px focus-ring, offset 3px on the outer element
disabled -> cursor not-allowed, opacity .55, face stays at rest offset
```

Offsets come from tokens `--press-rest` (4px), `--press-hover` (6px), `--press-active` (0). Reuse these for any new pressable surface. Components that use the pattern: button, card (interactive), press tile, checkbox, radio, switch thumb, active tab. Pill and tooltip variants use the same idea at their own radius.

## 2. Button

- Structure: `<button class="btn btn--primary"><span class="btn__face">Label</span></button>`. Ink base is the button; the face carries the visual.
- Variants: **primary** (accent face; one per region), **secondary** (paper face, the default tactile choice), **ghost** (flat, canvas face, outlined, no translate; hover tints to paper; active tints to soft accent; for tertiary or destructive secondaries).
- Sizes: `sm` (0.875rem text, padding 0.65em 1.15em), default (1.0625rem, padding 0.85em 1.6em), `lg` (1.125rem, padding 1em 1.85em). All preserve the press offset and a 44px minimum height.
- Type: Inter 600, line-height 1, letter-spacing -0.005em. Optional leading or trailing Lucide icon at 1.05em with 2px stroke and 8px gap.
- Reference snippet: `components/Get Started Button/get_started_button.txt` (primary button with a lightning icon).
- MallWisp use: "Start shopping" (primary, large), "Try demo shopping list" (secondary), "Confirm and continue" (primary), "I've reached the checkpoint" (primary), "I've completed this instruction" (secondary).

## 3. Inputs

- **Field wrapper:** label (Inter 600, 14px) above the input, optional hint (12px, mute) below, 8px gap.
- **Input:** canvas background, 2px ink border, 12px radius, padding 0.85em 1em, Inter 16px, placeholder in mute; hover tints to paper; focus shows the ink border plus a 3px outset ring in the focus-ring colour (`box-shadow: 0 0 0 3px var(--focus-ring)`; `bix-violet` on light surfaces), never a soft glow; disabled 60% opacity on paper.
- **With icon:** icon 1.1em in mute at the left, input padding-left 2.5em.
- **Search field** (`components/.../search_bar.txt`): shell with 2px ink border, leading search icon, input, trailing keyboard hint chip (`kbd`, 12px, paper, hairline border, 6px radius). Hover tints to paper; `:focus-within` adds the 3px ring. MallWisp use: the natural-language shopping prompt and the location text field (the keyboard chip is optional and omitted on mobile).
- **Textarea** (the shopping prompt): same border, radius and focus ring; min-height for three lines; character guidance in the hint.
- Always provide visible labels, error text in the hint slot (error colour plus an icon), and `aria-invalid` on errors.

## 4. Card

- Anatomy mirrors the button at a larger scale: ink base plus a face with padding 1.5rem, 12px radius, 2px border, gap 1rem.
- Variants: static (`card`), interactive (`card--interactive`: lift on hover, press on active, pointer cursor), paper (`card--paper`, face on paper), accent (`card--accent`, face on soft accent).
- Content slots: title (Space Grotesk 600, 18px), body (16px), meta row (14px, mute, hairline top divider, optional circular arrow chip that nudges 2px and turns accent on hover).
- Reference: `components/.../container.txt` (320px article card with badge, icon chip, title, body, meta, arrow).
- MallWisp use: shopping-list item cards, product cards, store cards, route stop cards, checklist cards. Never put a press button inside an interactive card; make the card the single press surface, or make the card static.

## 5. Checkbox

- Visually hidden `<input>` (kept keyboard accessible) plus a 22px box (1.35em) with a 6px radius: ink base, canvas face with 2px ink border at the rest offset.
- Checked: face fills with accent and an ink check mark is drawn with a 2.5px rotated border corner that scales in over 180ms. Hover lifts to 6px; active presses to 0; focus ring is forwarded to the visible box (3px, offset 3px).
- Reference: `components/.../todo_list.txt` (labelled "Remember this device").
- MallWisp use: purchased item toggles, store-visited toggles, facility filter selection (alongside chips).

## 6. Radio group (multiple-option selection)

- Fieldset with an uppercase 12px mute legend; options are inline-flex rows with a 22px round disc (ink base, canvas face, 2px border, 4px offset) and a 16px label.
- Checked: face turns accent and an 8px ink dot scales in. Hover lifts, active presses, focus ring on the disc.
- Reference: `components/.../mutiple_option_selection.txt`.
- MallWisp use: lift, escalator or stairs preference; "sort by" choices on discovery; start-location candidate selection.

## 7. Switch (toggle)

- 58x32 track with a 2px ink border and full radius, canvas when off and soft accent when on; a 22px thumb built with the press pattern (ink base, paper face offset by 3px, 5px on hover); thumb slides 200ms; checked thumb face turns accent.
- Reference: `components/.../toggle_button.txt` ("Tactile mode").
- MallWisp use: show or hide other floors on the map, reduced-motion preference (if surfaced), facility group toggles.

## 8. Tabs (segmented control)

- Ink frame with 4px padding and 4px gaps, 12px radius; inactive tabs use paper text on the ink frame (hover to canvas); the active tab is a paper pill with a 2px ink outline lifted by the rest offset (`aria-selected="true"`).
- MallWisp use: floor selector on the map (LGF, UGF, FF, SF, TF), views on the navigation screen (Map, Side view), items on the discovery screen.
- Keyboard: arrow keys move between tabs; the selected tab has `aria-selected`; panels use `role="tabpanel"`.

## 9. Press tile (signature element)

- Stacked pressable feature tile: small uppercase label, outlined icon chip (30px, 6px radius, 1px ink border, canvas), large display value (Space Grotesk 700, 2rem), optional caption (14px, mute). Min width 11rem.
- Variants: default (paper), accent (soft accent), inverse (accent face). Use a row of tiles to establish hierarchy without leaving the system language.
- MallWisp use: route summary metrics (distance, time, floors, stops), completion summary figures, welcome-screen feature highlights.

## 10. Badge

- Pill, 12px Inter 600, padding 0.35em 0.7em, paper face, 1px ink border. Variants: accent (soft accent fill), dot (adds a small accent dot before the text).
- MallWisp use: "Demo price", "Prototype data", "Exact match" / "Approximate match", floor chips, status tags ("Skipped", "Visited"). Required honesty labels always use badges or captions that meet 4.5:1 contrast.

## 11. Tooltip and explanation popup

- Trigger: pill button with an info icon and a short label (`components/.../explanation_popup_on_click.txt`, "What's this?").
- Bubble: ink base, canvas face with 2px ink border and 12px radius, 13px text, max width 240px, a rotated-square arrow, offset 14px above the trigger; opacity and 6px translate fade over 180ms; shown on hover and `:focus-within`; `role="tooltip"` with `aria-describedby`.
- MallWisp use: "Why this match?" explanations, "What does demo price mean?", checkpoint help. On touch devices the bubble must open on tap and close on a second tap or outside tap; do not rely on hover alone.

## 12. Loader

- Three pressed dots: 18px round, ink base, paper face with 2px border and a -4px offset; keyframes push each dot up to -9px, then down to 0 with 180ms stagger over a 1.05s loop; the first dot is accent. `role="status"` with an accessible label.
- Reduced motion collapses the animation to 1ms. MallWisp uses this for short AI waits; the planning animation (Screen 5) is a separate, richer scene tied to real progress.

## 13. Layout primitives

`.container` (max 1180px, gutter 1.5rem), `stack-sm/md/lg/xl` (vertical rhythm), `grid-2/3/4` with the responsive collapse in `design-system.md`, `divider` (1px hairline), eyebrow label, highlighted headline phrase (soft accent background behind a key phrase in the hero headline).

## 14. MallWisp-specific components (built from the primitives)

| Component | Based on | Notes |
|---|---|---|
| Shopping list item | Card | Item name, requirement chips, budget field, edit and remove controls |
| Clarification bubble | Card (paper) | Question text, answer options as radios or chips, Bix thinking sprite |
| Product card | Interactive card | Illustration, name, brand, attributes, "Demo price" badge, store and floor, match explanation tooltip, compare checkbox, "Choose this store" button |
| Comparison table | Cards in a grid | Side-by-side attributes, price, store, floor |
| Landmark candidate | Radio card | Landmark name, floor, description, map thumbnail |
| Route stop card | Card | Order number, store sticker, floor chip, distance; drag handle or move buttons |
| Preference selector | Radio group | Lift, escalator, stairs |
| Route metric | Press tile | Distance, time, floors, stops |
| Instruction panel | Bottom sheet (mobile) or side panel (desktop) | Next instruction, distance to checkpoint, buttons |
| Floor selector | Tabs | One tab per floor with the active floor highlighted |
| Facility filter | Chips with checkbox | Lucide icon plus label; toggles marker groups |
| Map controls | Ghost buttons | Zoom, recentre, reset view, show or hide other floors |
| Store sticker | Custom (see `design-system-screens.md`) | Miniature storefront with name label |
| Bix sprite | `bix.md` | Sticker outline plus hard ink shadow |
| Honesty banner | Badge or paper card | "Prototype data, not affiliated...", "Schematic map" |

## 14A. App shell components

| Component | Spec |
|---|---|
| Brand mark | Square press tile (about 32px, 6px radius, ink base, `primary` face) holding a simplified Bix face; beside it the "MallWisp" wordmark in Space Grotesk 700. Follows the Plinth `brand__mark` pattern in `html/preview.html`. Final art is designed and approved in the web-architect phase |
| Header (top bar) | Container width; brand left; journey progress centre (desktop) or a compact "Step 3 of 7" label (mobile); "Start over" ghost button right. Night treatment on Screens 2, 3, 4, 7, 8 and 11: `night` background, `night-text` text, 2px `night-line` bottom border, a `night-line` ring around the brand mark, a `primary` current-step pill and a light Start over button; white on Screens 1, 5, 9 and 12 (decision 0008) |
| Journey progress indicator | Seven steps: Describe, Review, Discover, Start point, Route, Navigate, Done. Current step bold with a `primary-soft` pill (a `primary` pill on the night header); completed steps show a check icon; never colour alone; `aria-current="step"` |
| Footer | Hairline top border; brand small; honesty labels ("Prototype data, not affiliated with any real mall or brand", "Demo prices", "Schematic map"); Plinth attribution in the README rather than the UI |
| Confirm dialog | Card face in a modal with an ink scrim; title, short message, primary and ghost buttons; focus trapped; `Esc` closes. Used by Start over and leaving navigation |
| Steps list | Ordered list of instructions with floor chip, distance and a check icon for confirmed steps; current step highlighted with `primary-soft`; accessible alternative to the map |
| Toast / inline notice | Paper card with icon and one line, for "Using demo answers because AI is unavailable" and similar; auto-dismiss off for important notices |

## 15. State matrix (every interactive component)

| State | Treatment |
|---|---|
| Rest | Offset 4px, ink outline |
| Hover | Offset 6px (pressables), tint to paper (inputs, ghost) |
| Active | Offset 0 |
| Focus-visible | 3px `--focus-ring` outline, 3px offset (3px ring on inputs); `bix-violet` on light surfaces, `primary` on midnight |
| Selected | Accent face or soft accent tint plus a check icon or text; never colour alone |
| Disabled | 55-60% opacity, `not-allowed`, no hover motion |
| Loading | Disabled look plus the loader or a progress label |
| Error | Error-coloured border text plus an icon and plain message; `aria-invalid` |
| Success | Accent tint plus a check icon and text |
| Empty | Short explanation, a next action, optionally a Bix pose |

## 16. Do and don't

**Do:** one primary action per section; pair every pressable with its dark base; reuse the offset tokens; honour reduced motion; use Lucide at 2px stroke; keep paper for faces and the canvas for pages.

**Don't:** add soft glows or drop shadows to components; tint the page background with the accent or paper; replace the 2px ink outline with a thinner or coloured border on pressables; mix icon libraries; stack two press components; create bespoke styling when a token or shared component exists.

## Related files and references

| File | Why it is referenced |
|---|---|
| `design-system.md` | Tokens, press motif, typography, accessibility |
| `design-system-screens.md` | Where each component is used and screen conventions |
| `product.md` | Behaviour the components support |
| `bix.md` | Bix sprite use |
| `engineering-standards.md` | Component implementation rules |
| `raw_references/website_design/components/` | Original component references |
| `raw_references/website_design/css/system.css` | Reference CSS |
