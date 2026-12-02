# 0027: F3 choices (storefront stickers)

Date: 3 December 2026. Status: accepted as a proposal (autonomous run). The owner can switch the style later with one change. Roadmap F-03 (sticker part only; F-03 stays unticked because the loading backdrop is not part of this sprint). Spec: `.kiro/specs/f3-storefront-stickers`.

## Context

Until now every screen drew the same simple sticker: a coloured sign over three window blocks. Each store had a different name but the same picture, and the category showed only as a colour. `design-system-screens.md` section 5 asks for one reusable component that draws a storefront from data, with names readable at 48px, no logos and a category shown by more than colour.

## Options considered

All options are on the dev comparison page `stickers.html` (gallery build only) at three sizes, with pros and cons and a wall of all 66 stores.

| Option | What | Outcome |
|---|---|---|
| 1 Flat | Flat front view in SVG | Built, not chosen |
| 2 Isometric | Three-quarter box in SVG | Built, not chosen |
| 3 Badge | Die-cut round badge with the category Lucide icon and the name | Built. **Used automatically at 48px and below** |
| (a) Detailed | Isometric storefront with a seeded sign, awning, door, lights, plants, props and a window display per category | Built. **Default at every larger size** |
| (b) CC0 sprites | Kenney City Kit Commercial, rendered to five WebP sprites, licence kept | Built for comparison only. They are grey office blocks, not shopfronts |
| (c) Owner images | Empty labelled slot | Needs owner-supplied images and a rights check |

## Choices

1. **One module chooses the style.** `src/ui/StoreSticker/sticker-style.ts` holds `ACTIVE_STICKER_STYLE = 'detailed'` and `SMALL_STICKER_STYLE = 'badge'`. Changing either constant changes every screen. `StoreSticker` (props `storeId`, `name`, `group`, `size`) is the only component screens use.
2. **Automatic small variant.** `size="sm"` is the 48px-tall size and always draws the badge, where a detailed front is too fine to read. `md` and `lg` draw the detailed storefront.
3. **Where it appears.** Planning lane (sm), route stop cards (sm, hidden on phones as in the approved route design), navigation "Store reached" panel (md), store arrival header (lg) and completion rows that have a store (sm, hidden on phones because the row text already names the store and the row became three lines tall).
4. **Discovery tiles are unchanged.** The tile's picture slot shows the product, not the store, and the store is a text line (decision 0005). A sticker there would change an approved tile design, so it needs an owner decision.
5. **Data, not art.** The look is seeded from the store id (FNV-1a hash), so it is stable and differs between stores. Colour comes from `categoryGroup` in `stores.json` through the eight category palette tokens. Screens pass the group from the map data they already load (`data.mall.map.stores[id].group`); `trip-data.ts` now returns `groups` instead of `colours`.
6. **Names and honesty.** Names are mixed-case plain text in the sign or on a white label chip, never a logo. Real brand names are plain text. The sticker is `aria-hidden`; the full name is always in the text beside it. The category is also shown by a Lucide icon.
7. **Small label on any surface.** The 48px badge name sits on its own white label with an ink outline, so it passes contrast on the midnight planning panel too (axe found the earlier transparent label failing there).
8. **No motion added.** Nothing animates in the sticker itself, so reduced motion is unaffected.

## Consequences

- Initial JavaScript rose from 185.3 KB to 193.6 KB gzip (budget 200 KB), because the detailed and badge SVG code is in the main bundle. About 6 KB of headroom is left. If a later sprint needs room, lazy-load `DetailedSticker` behind the badge.
- No new runtime dependency. Nothing is imported from `design/`. The old `StoreSticker.module.css` was removed.
- The Kenney sprites stay in the repo for the comparison page only (CC0; credit in the README is optional and given).

## Not built

The Archist-style loading backdrop (the other half of F-03). Option (c) art. Stickers in discovery tiles.
