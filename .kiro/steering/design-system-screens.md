---
inclusion: auto
name: design-system-screens
description: MallWisp screen-level design conventions: theme per screen, layout and states for each screen, the 3D mall map visual language, storefront sticker standards, motion catalogue, Bix placement in layouts, responsive behaviour and mood references. Use when designing, wireframing or building any screen, the map, storefront art, loading or transition animations.
---

# Design System: Screen, Map, Storefront and Motion Conventions

Companion to `design-system.md` (tokens and rules) and `design-system-components.md` (components). Behaviour comes from `product.md`; Bix details from `bix.md`. The whole-site structure and wireframes come from `web-architect.md` before detailed visuals. Everything here follows `raw_references/website_design/` first.

## 1. Theme and surface per screen

| Screen | Theme | Notes |
|---|---|---|
| 1 Welcome | Midnight (`night`) | Moon, soft stars, bat silhouettes, Bix hero, Plinth buttons with a darker press base and light faces |
| 2 Assistant | Light | Large prompt field, Bix thinking sprite, examples as chips |
| 3 Editable list | Light | Stack of item cards |
| 4 Discovery | Light | Item rail or tabs plus product cards and comparison |
| 5 Planning | Midnight | Animated scene with storefronts and progress |
| 7 Location | Light panel + midnight map area | Text field and candidate list beside or above a map preview |
| 8 Route summary | Light | Press tiles, ordered stop cards, preference radios, mini map |
| 9 Navigation | Midnight map + light panel | Full-bleed map, bottom sheet on mobile, side panel on desktop |
| 11 Store arrival | Light | Checklist card, store sticker, Bix |
| 12 Completion | Light with a midnight hero strip | Celebration, summary tiles |

**App header (decision 0008):** night treatment (`night` background, `night-text`, 2px `night-line` bottom border, `primary` current-step pill) on Screens 2, 3, 4, 7, 8 and 11; white on Screens 1, 5, 9 and 12. Selected cards keep the `primary-soft` fill with an ink outline.

On midnight surfaces the press base becomes a deep night tone, faces stay light or `primary`, outlines stay high contrast, and all text meets 4.5:1. Midnight areas are panels **inside** the locked 1180px column; the page background outside the column stays white on every screen.

## 2. Shared layout rules

- Mobile first. Single column on small screens; two or more columns from about 820px.
- The app shell (header with brand mark, journey progress indicator and "Start over"; footer with honesty labels) is specified in `design-system-components.md` section 14A. The navigation screen hides the footer and keeps a compact header to give the map space.
- One primary action per region; the primary action is always reachable without scrolling on mobile via a sticky action bar when needed.
- Page transitions are short fades or slides; never block input.
- Honesty labels are visible, not hidden in a tooltip alone.

## 3. Screen-by-screen design conventions

For each screen the design phase also defines loading, empty, error, disabled, selected and success states.

**1 Welcome.** Centre-stacked hero: eyebrow, display headline with a highlighted key phrase, one supporting paragraph, primary and secondary buttons, Bix large (friendly or flying wave), animated mall silhouette or floor slabs behind. Optional row of press tiles ("Tell us what you need", "Compare stores", "Follow Bix") as a how-it-works strip. Costume characters are original art added in Final Mode.

**2 Assistant.** Prompt textarea inside a card, with example chips ("Running shoes under 4,000 rupees"), a manual-entry toggle, and a "Use demo list" secondary action. When the AI runs, show the loader and Bix thinking. Clarifications appear as chat-like cards above the input; answers are chips or radios.

**3 Editable list (chosen: list + editor, decision 0004).** On laptop, a list of item cards on the left (name plus key badges, selected item highlighted) and an editor card on the right (name, budget, brands, use or occasion, other details, remove). On phones, tapping an item opens the editor as a bottom sheet. Sticky bottom bar with "Confirm and continue".

**4 Discovery (chosen: minimal tile, decision 0005).** Item tabs and sort radios over a grid of minimal product tiles (2 per row on phones, 4 on laptop). Each tile shows a small picture, name, demo price, floor code and store, one match badge (exact, different brand, over budget), a "Details" toggle that unfolds attributes and the match reason, an icon-only compare toggle and a "Choose" button (the explicit destination action, with a clear chosen state). A compact sticky bar shows compare and chosen counts with Back, Compare and Continue; on phones the Back and Compare buttons become icons. S12 (decision 0034): product pictures are original SVG illustrations per category; several products can be chosen per item; tabs of items without a store get a yellow dot once something is chosen; a visit-only item shows a short "Nothing to choose here" card.

**5 Planning (chosen: checklist + stops, decision 0005).** Midnight panel. Left: a checklist of the real planning stages (Finding your stores, Arranging destinations, Planning floor changes, Preparing checkpoints) with done, active and waiting states, plus a progress bar of press segments. Right: "Your stops, in order", where each chosen store (number, sticker, floor, added distance) slides into its numbered place as Bix orders them, with a small Bix thinking pose. The title changes per stage. Show actual stage progress; no fake percentages. A "Skip animation" link and the "See my route" action appear as in the other screens. Planning speed (S11, decision 0029): stops slide in one by one during "Arranging destinations"; every timing lives in `src/features/planning/timing.ts`. Scene locked in S12 (decision 0034): scene A, Bix bobs beside the stops with a speech bubble; the page keeps one layout while loading (no pop-in).

**7 Location.** Text field with examples; resolved result as a "landmark card" (name, floor, description) with a highlighted marker on a small floor map; ambiguous candidates as radio cards; "Yes, this is me" and "Not right" actions; manual alternatives (choose a landmark, tap the map). S12 (decision 0034): the AI-limits note (shared `AiNote`) sits above the text field; a selected example chip pressed again clears the text and the result.

**8 Route summary (chosen: grouped by floor, light theme, decisions 0004 and 0006).** The route is a vertical timeline split into floor sections (ink header band with floor name and stop count, paper body with the start card in `primary-soft` or the stop cards and walking lines). A thin grey centre line (2px, `#CFC6B8`) joins the floor sections, and floor changes sit centred on it as dashed "Escalator up to First Floor" pills. Stop cards show the order number, store sticker, store and item, and reorder and remove buttons. A sticky "Trip summary" card on laptop holds the four totals, the lift/escalator/public-stairs preference, the mini map and "Start navigation". On phones the summary moves to the top and a sticky bottom bar shows the totals and a Start button. Recalculation shows an inline loader. Scroll reveal (S11, decision 0029): floor headers, the start card, stop cards, walk lines and floor-change pills fade and slide in at 50% visible and out below it, each time; static under reduced motion; a focused item always shows. "Switch store" opens Discovery for that item only with "Back to route", which returns here with the start kept.

**9 Navigation.** See section 4. Locked (decision 0008): dark map with a light instruction panel. The light-map alternative is closed. Layout: map fills the viewport; a floor tab bar floats on top with clear space below it; facility filter chips sit under the floor tabs on laptop and, on phones, are hidden behind a menu (hamburger) button at the top of the map controls that opens a "Show on map" panel; map controls on one side; instruction panel at the bottom (mobile) or right (desktop). The panel shows the next instruction in large type, distance to the checkpoint, floor transition callout, and the two key buttons ("I've completed this instruction", "I've reached the checkpoint"). Secondary controls (I'm somewhere else, Skip, Change next, Add facility stop, Pause) live in an overflow or action sheet with clear labels. S12 (decision 0034): only the active floor is drawn; washroom, seating, refreshments and restaurant use original facility sticker art (`src/ui/FacilitySticker`) on the map markers, the filter chips, the add-stop sheet and the "Stop reached" card; the add-stop sheet has a Restaurant list ordered by floor.

**11 Store arrival.** Store sticker header, "You've arrived" callout with Bix, a checklist of items for that store with purchase checkboxes, "Store visit complete" action, and next actions. S12 (decision 0034): leaving with unticked items opens a checklist pop-up; visit-only items read "Visited".

**12 Completion (decisions 0004 and 0006).** Celebration moment (Bix celebrating) in the midnight hero, then the light "Bought" and "Still on your list" cards with the actions (Guide me to an exit, Start a new list); bought items use ink names and a `#CFC6B8` border. At the bottom, four static summary tiles (stores, items bought, distance, time) in **soft rainbow** tints (lilac, cream, footwear blue, services mint, each with an icon chip in the full colour) and the **sticker** style: 4px white ring, 2px ink outline, hard 6px ink offset shadow and a slight alternating tilt, no press base. Bix (S11, decision 0029): flying Bix glides into the lilac tile, then turns to the celebrating pose with a squash, the sparkles play and he bobs; still celebrating pose under reduced motion.

## 4. Mall map visual language

References (mall images in `raw_references/mall_layout/3D_mall_references/`):

- **Target output:** `mall_3D_reference_1_floor.jpeg`. A cut-away three-quarter view of one floor: white walls with visible height, warm terracotta corridor floor, cream or pale-yellow shop floors, a green atrium garden, escalators descending through voids, store name boards on shop fronts, small people and fixtures for scale.
- **Navigation look:** `sample_mall_3D_reference_navigation.jpeg`. The same scene desaturated to greys except the destination store (warm highlight) with a bright route line ending in an arrow, and an entrance label pill ("Main Entrance") at the start.
- **Multi-floor view:** `3d_reference_1.jpeg`. Stacked isometric floor slabs on a blue field, a glowing route linking floors via stairs and escalators, a map pin for the current location, and a phone UI with a bottom sheet showing "My Location", the destination, a Start button and steps with distance.
- **Alternative:** `minimilistic_3D_building_reference.jpeg`: a light blueprint-style cut-away. Not the primary.

MallWisp adaptation:
- Procedural cut-away floors generated from mall data, stylised and schematic (not photoreal), three-quarter camera at about 35-45 degrees, clean outlines, readable at phone sizes.
- Floor surfaces: corridor tone, shop floor tones by category, green atrium, translucent glass where useful. Walls light with a thin outline; wall height visible.
- Store boards show names. Selected destination stores are highlighted with the `accent` colour; other stores are neutral.
- The route is a thick line in `route` colour with a dark outline and arrowheads; it is drawn only on valid graph edges and climbs through lifts, escalators or stairs with a visible vertical segment.
- Current floor full colour; other floors faded by default, hidden via a toggle; the side view shows stacked slabs with the active slab highlighted.
- Markers: user position ring (last confirmed), Bix sprite, store pins, facility glyphs (Lucide plus labels), start label pill. Fire exits use a distinct safety style and are never part of the route.
- Facility filters toggle marker groups; a legend explains symbols; colour is never the only signal.
- Props (people, tables, plants) are instanced and sparse; no dense crowds.
- Performance: only the active floor is built in full detail; other floors are simplified outlines; lazy-load the 3D chunk; maintain a smooth frame rate on a mid-range phone, or fall back to the isometric SVG renderer from the same data.
- Label: "Schematic map, not an official floor plan".

### Map and category colour tokens (approved at the design lock)

| Token | Hex | Use |
|---|---|---|
| `map-bg` | `night` `#1B1533` | Scene background behind the floor slabs |
| `map-corridor` | `#E7C3A5` | Walkable corridor floor (warm terracotta, as in the target reference) |
| `map-shop-floor` | `#F6EBD3` | Default shop interior |
| `map-atrium` | `#9CC58A` | Atrium garden and green areas |
| `map-wall` | `#FFFFFF` with `#CFC6B8` 1px outline | Walls and partitions |
| `map-void` | `#2B1F47` at 60% | Atrium voids looking down |
| `map-selected` | `accent` `#FF9F4A` | Selected destination stores |
| `map-route` | `route` `#2FD6E6` with a 2px ink outline | Route line and arrows |
| `map-faded-opacity` | 0.18 | Non-active floors |
| `map-desaturate` | 70% | Non-selected stores while navigating |

Store category palette (sign boards, stickers, shop floor tint; one each): fashion `#E8A0BF`, footwear and sports `#7FB3E6`, beauty `#F4B183`, electronics `#8E9BEF`, home and gifts `#E6C86E`, food and beverage `#F08A6C`, entertainment `#B99AF0`, services `#9ED2C6`. Category is also shown by a Lucide icon on stickers and pins, never by colour alone.

## 5. Storefront sticker standards

References: `store_sticker_representation.jpeg` (a colourful miniature shopfront with sign board, glazing, interior hints and plants on cream paper) and `store_art_style.jpeg` (flat architectural illustration, warm oranges and browns, small figures, paper texture), the latter for the loading backdrop in Final Mode.

- One reusable component renders a storefront from data: store name on a sign board, category colour palette, sign shape variants, door and window blocks, optional plants and awning; consistent proportions and outline weight across all stores.
- No unique illustration per store unless it clearly improves the experience.
- Names stay readable at 48px height; use mixed-case sign text; avoid logos or real brand marks.
- Stickers get a 2px ink outline and a hard offset ink shadow, matching the press motif.
- Use in: planning animation lane, route stop cards, store arrival header, discovery cards, completion lists.
- Provide a simplified building-icon variant for small sizes.

## 6. Motion catalogue

| Moment | Motion | Mode |
|---|---|---|
| Press | 120ms translate, 180ms colour | Initial |
| Screen change | 150-200ms fade or slide | Initial |
| AI waiting | Loader dots, Bix bob | Initial |
| Planning scene | Store lane scroll, Bix glide, progress segments | Initial (medium), Final (rich) |
| Floor transition | Lift doors close and open, Bix rises or descends, floor label changes | Initial (simple), Final (rich) |
| Checkpoint confirmed | Marker pulse, Bix hops to the next node, next segment highlights | Initial |
| Celebration | Confetti-like sparkle shapes, Bix celebrating | Final |
| Map camera | Eased pan and zoom to the active floor or route | Initial |

All motion honours `prefers-reduced-motion` with static equivalents. Animation never delays a functional action. Initial Mode: medium animation; Final Mode: high-quality animation.

## 7. Bix in layouts

Placement and poses are defined in `bix.md`. In layouts: Bix never covers primary controls; on mobile he shrinks or moves into the corner of a card; he has a speech-bubble style callout (outlined, hard offset) for short messages; he appears on welcome, waiting, empty and error states, planning, navigation callouts, pause, completion. A site-wide companion that follows app state and yields to any in-screen Bix is allowed (`bix.md` section 6A, decision 0026).

## 8. Responsive behaviour

| Width | Behaviour |
|---|---|
| Up to 560px | One column; bottom sheet panels; sticky primary action bar; tabs scroll horizontally |
| 561 to 820px | Two columns for grids; side-by-side comparison with horizontal scroll |
| Above 820px | Multi-column layouts (up to 4 cards per row above about 1100px); navigation uses a 360px side panel next to the map; larger Bix |
| Wider than 1180px | Locked page frame: everything, including header, footer and the navigation map, stays in the centred 1180px column; white side space (see `design-system.md` section 7) |

Touch targets 44px or more, no hover-only interactions, no layouts tied to one screen size.

## 9. Mood references (not shipped)

From `image_references/anime_styled_component_websites/`: character-led hero compositions, bold outlines, sticker-like illustrated assets, high-energy colour accents against dark backgrounds, strong card grids, and playful section dividers; one mobile shopping UI reference shows dark e-commerce cards, filter chips and a bag screen. Use these for mood and composition only and adapt to Plinth. From `image_references/welcome screen/`: friendly costumed characters, balloons, bats and a bright playful tone; recreate the spirit with original art, never the images.

## 10. Screen design review

Check hierarchy, shared components, theme, states, Bix placement, honesty labels, responsive behaviour, reduced motion, and consistency with neighbouring screens.

## Related files and references

| File | Why it is referenced |
|---|---|
| `design-system.md` | Tokens and rules |
| `design-system-components.md` | Components used on each screen |
| `product.md` | Behaviour and states per screen |
| `bix.md` | Poses and placement |
| `web-architect.md` | Whole-site design workflow |
| `mall-data.md` | Data driving the map and storefronts |
| `raw_references/mall_layout/3D_mall_references/` | Map and storefront references |
| `raw_references/image_references/` | Bix and mood references |
