# F3 Requirements: Storefront stickers (options compared, one proposed)
Roadmap: F-03 (storefront sticker part only; the loading backdrop part and F-03 itself stay unticked). Mode: Final.
Approval: given in the autonomous run. The owner asked for stickers that "look really good, not plain shapes and flat colours" and to see all options before choosing. The owner was NOT present when this spec was written and may review it in the PR. The owner allowed Final Mode before Initial Mode is declared complete. No push, no deploy, no live AI call. Node 24.22.1 only.

## 1. Objective
Give every store a storefront sticker that looks illustrated and different from its neighbours, and let the owner compare all candidate styles on one page before one is chosen.

## 2. User problem
The current sticker is a grey-box shopfront with a coloured sign: all 66 stores look the same apart from one colour. The reference art (`store_sticker_representation.jpeg`, `store_art_style.jpeg`, private, style only) shows a shaped sign, a glowing window with a display, plants and warm detail.

## 3. Scope
In (this feature, FEAT-001): a comparison dev page `stickers.html` (gallery build only) with six options; sticker components for options 1, 2, 3 and (a); a style-selector module; an option (b) set of CC0 sprites with the licence; an option (c) empty slot; tests. Out of FEAT-001: switching the app to the chosen style, docs, the decision record and the verification report (FEAT-002); the Archist-style loading backdrop; real product photography.

## 4. Options
| Option | What |
|---|---|
| 1 | Flat shopfront as in `design-system-screens.md` section 5 |
| 2 | Isometric mini-shopfront in the 3D map's angle and tokens |
| 3 | Die-cut circular badge with the Lucide category icon and the name |
| a | Detailed illustrated isometric SVG built in code: depth and shading, per-category window display, per-store variety from a hash of the store id |
| b | Free CC0 3D asset pack rendered to sprites (Kenney City Kit Commercial) |
| c | AI-generated illustrations: an empty labelled slot only |

## 5. Functional requirements
- FR1 (page) `stickers.html` shows, for each option, a real store from `stores.json` for every category group (12 groups) at three sizes: large (store arrival header), medium (route stop card, planning lane) and small (48px tall). Each option has a short pros and cons note.
- FR2 (gallery only) The page is a gallery-mode input in `vite.config.ts` and is absent from the production `dist`.
- FR3 (category mapping) The 12 `categoryGroup` values map onto the 8 store category palette colours (`design-system-screens.md` section 4) and each has one Lucide icon. The category is never shown by colour alone.
- FR4 (variety) Option (a) derives sign shape, awning kind and stripe count, door, door side, lights, plants, a small prop, trim and wall colour and pillars from a hash of the store id. Same id, same look. The 66 stores give at least 60 distinct trait combinations.
- FR5 (window display per category) Option (a) draws shoes on shelves (footwear), mannequins (fashion), gadgets (electronics), cups and a menu board (food and beverage), products (beauty), toys (toys and entertainment), home goods, groceries, books, glasses (services), jewels, and a cinema window.
- FR6 (style kept) Every SVG option keeps the 2px ink outline and a hard offset shadow (no blur, no glow) and uses only palette colours.
- FR7 (names readable) Names use mixed case and no logos or real brand marks (plain text). At the small size and, for the isometric styles, at the medium size, the name sits in a label chip (about 10 to 11px) under the art; the sign shows soft bars instead. At 48px height the chip truncates with an ellipsis, and the full name is always in the text beside the sticker.
- FR8 (option b) The sprites are rendered offline from CC0 GLB files with the repository's own three.js. They are committed only together with the licence file, whose text says CC0.
- FR9 (option c) A dashed empty slot at each size labelled "needs owner-supplied images; rights to check". No image is generated.
- FR10 (selector) One module (`StyledSticker.tsx`) renders a sticker in a given style and holds `ACTIVE_STICKER_STYLE`. The existing `StoreSticker` and the four screens that use it are unchanged in FEAT-001.
- FR11 (motion) None added. If any is added later it honours `prefers-reduced-motion`.

## 6. Constraints
SVG generated in code. No new runtime dependency. Initial JavaScript at or under 200 KB gzip (185.3 KB before this sprint; the new code is not imported by the app in FEAT-001). Nothing imported from `design/` (decision 0007). The private reference images were viewed from `origin/rawfile` into a temporary folder outside the repository and are never committed or copied. No live AI call.

## 7. Data and AI
No data change. No AI call.

## 8. Edge cases
Unknown or missing `categoryGroup` falls back to a services-style sticker. Very long names split into at most two lines and then shrink to a minimum size. The page works without WebGL (sprites are plain images).

## 9. Acceptance criteria
- AC1 `stickers.html` builds in gallery mode and is absent from `dist`.
- AC2 Every category appears for every option at the three sizes.
- AC3 Option b shows licensed sprites with the licence file; option c is an empty labelled slot.
- AC4 Unit tests cover hash determinism, variety, category mapping against `tokens.css`, name layout and rendering of every style and size.
- AC5 `npm run ci:build` passes on Node 24 and `check:sizes` stays within budget.
