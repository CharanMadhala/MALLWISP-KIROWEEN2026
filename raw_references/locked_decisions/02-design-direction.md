# 02 - Design Direction (Locked)

Feeds `design-system.md` and `web-architect.md`. Priority rule: **everything in `raw_references/website_design/` is the first priority.**

## 1. Source hierarchy for visual decisions

1. `website_design/root/DESIGN.md`, `css/system.css`, `html/`, `components/`, `screenshots/`, `color palette/`, `fonts.txt`, `icon pack/` (the "Plinth" system).
2. Locked MallWisp adaptations in this file.
3. Mall-specific visual references in `mall_layout/3D_mall_references/`.
4. Mood references only: `image_references/anime_styled_component_websites/` and `image_references/welcome screen/`. These are third-party works; they inform mood and composition and are never shipped.

## 2. Plinth structure (kept as-is)

- Pressable surfaces: dark base layer, paper top face with 2px ink outline, translateY(-4px) at rest, -6px on hover, 0 on press. 120ms transform, 180ms colour, easing `cubic-bezier(0.2, 0.7, 0.2, 1)`.
- Radius: 12px main, 6px for checkbox, 999px for badges. Borders: 2px strong, 1px hairline, 3px focus.
- Max width 1180px, gutter 1.5rem. Tap targets 44px or more.
- Fonts: **Space Grotesk** (500/600/700) for display, **Inter** (400/500/600) for body and UI, self-hosted.
- Icons: **Lucide** only, 2px stroke, `currentColor`.
- Components in the reference: button (primary, secondary, ghost, sizes), input, card (static, interactive, paper, accent), checkbox, tabs, press tile (default, accent, inverse), badge, loader, search bar, toggle, multi-option select, to-do list, popup, container.
- Honour `prefers-reduced-motion`.
- No soft drop-shadow glows on UI components (Plinth rule).

## 3. MallWisp palette (proposal, pending approval from a static preview)

Neutrals stay Plinth: canvas `#FFFFFF`, paper `#FAF7F2`, ink `#111111`, mute `#5A5A5A`, hairline `#EBE6DD`.

Coral is replaced by colours sampled from the Bix renders and the Halloween references:

| Token | Proposed | Role |
|---|---|---|
| `primary` (Wisp Lilac) | `#B7A4F5` | Primary action face, checked state, focus ring. Ink text on it passes AA. |
| `primary-soft` | `#E6DEFF` | Tinted highlights, accent tiles, badges. |
| `bix-violet` | `#5F4679` | Bix body mid-tone, headings on soft surfaces, wing accents. |
| `night` | `#1B1533` | Midnight surface (welcome, loading, map). Sampled from Bix shadow tones. |
| `night-raised` | `#2B1F47` | Raised panels on midnight. |
| `accent` (Pumpkin) | `#FF9F4A` | Sparse Halloween accent, selected store highlight, celebratory moments. |
| `route` (Cyan) | `#2FD6E6` | Navigation route, current position ring. Never used as body-text colour on light surfaces. |
| `cream` | `#F3DDB0` | Bix belly tone; warm highlight. |
| `error` | `#C0392B` | Errors (Plinth). |

Rules: one primary action per region. Accent colours never carry meaning alone; pair with icon or label. Text contrast 4.5:1 or better for body, 3:1 for large text.

## 4. Theme strategy

- Light-first for content screens (2, 3, 4, 8, 11, 12).
- Midnight treatment for atmospheric screens: Welcome (1), planning animation (5), navigation map (9) and location confirmation (7) map area. On midnight surfaces the press base becomes a darker night tone and the face stays light or lilac.
- Atmospheric glow (moon, route light) is allowed inside scenes only, not on buttons, cards or inputs.
- Halloween shows through Bix, moonlit scenes, bat silhouettes, themed loaders and floor transitions. No scattered pumpkins or skulls.

## 5. Mall visuals

| Reference file | Use |
|---|---|
| `mall_3D_reference_1_floor.jpeg` | **Target output** for the main floor view: cut-away three-quarter view, walls with height, store signs, atrium voids with escalators. |
| `sample_mall_3D_reference_navigation.jpeg` | Navigation look: other stores greyed, destination highlighted, glowing route with a start label. |
| `3d_reference_1.jpeg` | Side multi-floor view: stacked floors, active floor highlighted, route linking floors. |
| `minimilistic_3D_building_reference.jpeg` | Alternative minimal blueprint style; not the primary. |
| `store_sticker_representation.jpeg` | Storefront sticker style (reusable miniature storefront illustrations with store names). |
| `store_art_style.jpeg` | Flat architectural style for the loading backdrop (Final Mode pass). |

Store art: reusable storefront components parameterised by store name, category colour and sign shape. No unique illustration per store.

## 6. Welcome screen

Midnight background, Bix as hero, original friendly costume silhouettes. The stock Halloween images are mood only. Initial Mode uses Bix and simple original shapes; original characters are a Final Mode task.

## 7. Process

Wireframes of the whole site first (via `web-architect.md`), then shared components as static previews with mock data, then approval, then implementation. Initial Mode uses medium animation; Final Mode adds high-quality animation.
