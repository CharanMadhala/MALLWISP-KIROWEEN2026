---
inclusion: always
---

# MallWisp Design System (core)

The single source of truth for MallWisp's visual language. This always-on file holds the rules and tokens every UI change needs. Detailed component specs are in `design-system-components.md` and per-screen, map, storefront, motion and Bix-placement conventions in `design-system-screens.md` (both load automatically for UI work). Product behaviour is in `product.md`; the mascot is in `bix.md`.

## 1. Reference priority and fidelity

**The approved previews are the visual target (decision 0007). The design is locked (decision 0009): further design changes are made in Final Mode, after the whole application is verified working, unless the owner approves otherwise.** `design/previews/` (with `design/wireframes/` and the decision records) is the approved MallWisp version of Plinth. The real website must look and behave the same as these previews: layout, spacing, colours, type, components, states and responsive behaviour. For anything the previews show, they win over the raw references below; for anything they do not show, use the list below.

**Copy, never link.** The app rebuilds the previews as React components and CSS Modules inside `src/` (tokens in `src/ui/`). Code in `src/` never imports, links to or loads anything from `design/` (no relative paths into `design/`, no shared stylesheet). Differences on purpose: fonts are self-hosted (the previews use Google Fonts); Lucide comes from the npm package (the previews use a CDN); mock data is replaced by the real `data/` repository; the preview toolbar (State and Design option switchers) and wireframe placeholders are never rebuilt. `design/` stays where it is, unchanged except through an approved design change, which also updates the matching preview.

1. **First priority among raw references:** everything in `raw_references/website_design/`: `root/DESIGN.md` (the Plinth system), `css/system.css`, `html/cover.html` and `html/preview.html`, `components/` (button, card, tooltip, radio group, search field, checkbox, switch, loader), `screenshots/`, `color palette/`, `fonts.txt`, `icon pack/` (Lucide).
2. Locked MallWisp adaptations: `raw_references/locked_decisions/02-design-direction.md`.
3. Mall visuals: `raw_references/mall_layout/3D_mall_references/`.
4. Mood only, never shipped: `image_references/anime_styled_component_websites/` and `image_references/welcome screen/`. Third-party designs.

**Reference fidelity rule.** When the owner supplies a visual reference for a component or screen:
1. Study it: layout, spacing, proportions, typography, colours, shapes, component styling, states, interactions, overall aesthetic.
2. Decide whether it is a single component or a whole screen. A component reference is not a screen reference.
3. Reproduce its design principles faithfully, adapted to this design system, responsiveness and functionality.
4. Do not merely take inspiration and invent an unrelated design.
5. If it conflicts with an approved decision, ask before proceeding.
Never invent brand colours, typography or styles without approval. Use the `design-reference-to-ui` skill for the workflow.

## 2. Identity

Premium, tactile, friendly. A moonlit "magical mall", not a horror game and not a generic chatbot. Brand: a "MallWisp" wordmark in Space Grotesk 700 beside a Bix-face brand mark in a small press tile (the Plinth brand-mark pattern), designed and approved in the `web-architect` phase (spec in `design-system-components.md` section 14A). Halloween is part of the product through Bix, moonlit scenes, bat silhouettes, themed loaders and floor transitions. Avoid scattered pumpkins, skulls, random decorations, low-contrast darkness, and animation that slows functional actions. Principles: strong visual hierarchy, consistent spacing and type, clear calls to action, high contrast, restrained purposeful motion, consistent cards and components, responsive layouts.

## 3. The press motif (from Plinth)

Every pressable surface is a dark ink base with a paper face offset upward:
- rest `translateY(-4px)`, hover `-6px`, active `0`;
- face has a 2px ink border and a 12px radius;
- transform 120ms, colour 180ms, easing `cubic-bezier(0.2, 0.7, 0.2, 1)`;
- disabled keeps the rest offset, 55% opacity, `not-allowed` cursor;
- never stack two press components inside each other; the outermost surface carries the press;
- no soft box-shadow glows on UI components; depth is structural.

## 4. Colour tokens

Plinth neutrals (locked): canvas `#FFFFFF`, paper `#FAF7F2`, ink `#111111`, mute `#5A5A5A`, hairline `#EBE6DD`.

MallWisp colours replace Plinth's coral. **Approved at the design lock (decisions 0008 and 0009). Changing a hex value needs an approved design change, normally made in Final Mode.**

| Token | Hex | Role |
|---|---|---|
| `primary` | `#B7A4F5` | Primary action face, checked state, focus ring on midnight surfaces |
| `primary-soft` | `#E6DEFF` | Tints, accent tiles, badge fills, selection |
| `bix-violet` | `#5F4679` | Brand mid-tone, headings on soft surfaces, **focus ring on light surfaces** (about 8:1 on white; lilac is only about 2.2:1 and fails the WCAG 2.2 focus minimum of 3:1) |
| `night` | `#1B1533` | Midnight surfaces |
| `night-raised` | `#2B1F47` | Panels on midnight |
| `accent` | `#FF9F4A` | Sparse Halloween accent, selected store highlight |
| `route` | `#2FD6E6` | Route line, position ring |
| `cream` | `#F3DDB0` | Warm highlight (Bix belly tone) |
| `error` | `#C0392B` | Errors |
| `night-base` | `#0B0816` | Press base layer on midnight surfaces |
| `night-line` | `#8C7AAA` | 2px outline around the press base and dividers on midnight (about 4.5:1 on `night`); the Plinth ink base (#111) disappears on `night` |
| `night-text` | `#F4F0FF` | Primary text on midnight |
| `night-text-muted` | `#C9BEEA` | Secondary text on midnight (about 10:1) |

Plinth usage rules carried over: the white canvas leads; paper is for faces and quiet panels, never the page; ink carries every component outline and text; the accent colour is for one primary action per region, the focus ring, checked states and selective highlights, never large competing blocks; body text 4.5:1 contrast or better, large text 3:1; colour never carries meaning alone.

Semantic aliases to define in code (mirroring Plinth): `--surface-page`, `--surface-face`, `--surface-tint`, `--text-primary`, `--text-secondary`, `--text-on-primary`, `--border-strong`, `--border-quiet`, `--accent`, `--focus-ring`.

## 5. Themes

Light-first for content screens (2, 3, 4, 8, 11, 12). The app header bar uses the night treatment on Screens 2, 3, 4, 7, 8 and 11 and stays white on Screens 1, 5, 9 and 12 (decision 0008). Midnight treatment for Welcome (1), the planning animation (5), the navigation map (9) and the map area of location confirmation (7). Atmospheric glow (moon, route light) lives inside scenes only, never on cards, buttons or inputs. On midnight, pressables use a `night-base` layer with a 2px `night-line` outline, a light paper or `primary` face with ink text, `night-text` for surrounding text, and a `primary` focus ring. Details in `design-system-screens.md`.

## 6. Typography

Space Grotesk (500, 600, 700) for display and headlines; Inter (400, 500, 600) for body, UI and labels. Self-hosted. Scale (rem, px):

| Token | Size | Weight | Notes |
|---|---|---|---|
| display-xl | 4rem / 64px | 700 | line-height 1.1, tracking -0.02em |
| display-lg | 3rem / 48px | 700 | same |
| headline-lg | 2.25rem / 36px | 600 | line-height 1.15 |
| headline-md | 1.5rem / 24px | 600 | line-height 1.2 |
| title-md | 1.125rem / 18px | 600 | line-height 1.3 |
| body-lg | 1.0625rem / 17px | 400 | line-height 1.55 |
| body-md | 1rem / 16px | 400 | |
| body-sm | 0.875rem / 14px | 400 | secondary text |
| label-sm | 0.75rem / 12px | 600 | uppercase, tracking 0.08em |

Never set display text in Inter or body text in Space Grotesk. Paragraph measure 55-75 characters. Eyebrow labels three words or fewer. Reduce display sizes on mobile.

## 7. Spacing, shape and layout

Spacing: 2xs 0.25rem, xs 0.5, sm 0.75, md 1, lg 1.5, xl 2, 2xl 3, 3xl 4.5. Gutter 1.5rem (1rem at 560px and below).

**Page frame (LOCKED, option C, decision 0003):** the whole site lives in one centred column with a **max-width of 1180px**. On screens wider than 1180px the space on both sides is plain **white** (`#FFFFFF`) with no decoration. The header, footer, content and the navigation map all stay inside this column; nothing spans the full window width. Midnight areas (Welcome, Planning, Navigation map, Location map) are dark panels inside the column, so the sides stay white on every screen. Below 1180px the column is the full width. Reference: `design/wireframes/layout-frame.html`. Radius: sm 6px (checkbox, small chips), md 12px (primary), lg 18px, xl 24px, full 999px (badges, switches, radios). Borders: 2px strong ink, 1px hairline, 3px focus. Grids of 2-4 columns above 820px, two columns at or below 820px for 3-4 column grids, one column at or below 560px. Medium-low density; tap targets at least 44px via padding.

## 8. Iconography

Lucide only (ISC). 2px stroke to match outlines, size about 1.05em-1.1em, inherit `currentColor`. Never mix icon libraries or draw custom paths that drift from the 2px stroke language (custom Bix and map-facility artwork is the only exception and lives outside the icon set). Facility markers pair a Lucide glyph with a text label.

## 9. Accessibility

Contrast as above; 44px minimum tap targets; 3px visible focus ring, `bix-violet` on light surfaces and `primary` on midnight, at least 3:1 against its background (forwarded to the visible box for hidden inputs); keyboard operability for every control; semantic labels, `aria-selected`, `aria-describedby`, `role="tooltip"` where used; never rely on colour alone (pair with icon or text, including route and status); error messages in plain language with a next action; map actions reachable without gestures; `prefers-reduced-motion` collapses transitions to 1ms and replaces looping animation with static states.

## 10. Motion (summary)

Subtle, purposeful, restrained. Press transitions as in section 3. The planning animation reflects real progress. Initial Mode uses medium animation; Final Mode adds richer motion. Animation never delays an action. Full catalogue in `design-system-screens.md`.

## 11. Consistency and review

- Use tokens and shared components, not raw values or one-off styles.
- No screen develops an unrelated visual identity.
- Prefer reusable components; avoid excess gradients, shadows and decoration.
- Prioritise readability, usability and hierarchy over decoration.
- Do not confuse visual design with technical choices; implementation lives in `engineering-standards.md`.
- When an approved design decision changes, update this file and check affected screens and components.

Review checklist for any UI change: tokens used; press motif intact; fonts and icons correct; contrast met; responsive at mobile, tablet and desktop; all states present; Bix per `bix.md`; labels for demo data present; reduced motion honoured.

## Related files and references

| File | Why it is referenced |
|---|---|
| `design-system-components.md` | Full component specs and states |
| `design-system-screens.md` | Screen conventions, map, storefronts, motion, Bix placement |
| `product.md` | Screen and interaction requirements |
| `bix.md` | Mascot appearance and usage |
| `web-architect.md` | Website structure and wireframe workflow |
| `engineering-standards.md` | How tokens and components are implemented |
| `documentation-governance.md` | Where design decisions are recorded |
| `design/previews/`, `design/wireframes/` | Approved visual target for the real website (copy, never link; decision 0007) |
| `raw_references/website_design/` | Primary raw visual source (Plinth) |
| `raw_references/locked_decisions/02-design-direction.md` | Locked adaptations |
