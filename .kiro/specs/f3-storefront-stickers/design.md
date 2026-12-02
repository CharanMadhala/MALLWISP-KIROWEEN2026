# F3 Design: Storefront stickers
Roadmap: F-03 (sticker part). Mode: Final.

## 1. Files
| File | Role |
|---|---|
| `src/ui/StoreSticker/sticker-model.ts` | Pure: category mapping, FNV-1a hash, `pick`, `storeVariety`, `splitName`, `fitFontSize`, colour mix |
| `src/ui/StoreSticker/StickerIcon.tsx` | One Lucide icon per category group |
| `src/ui/StoreSticker/StickerFrame.tsx` (+ css) | Width per size, hard offset shadow, label chip for small sizes |
| `FlatSticker.tsx`, `IsoSticker.tsx`, `BadgeSticker.tsx`, `DetailedSticker.tsx` | Options 1, 2, 3, (a) |
| `window-displays.tsx`, `sticker-parts.tsx` | Per-category window art, sign shapes, plants, sign text |
| `StyledSticker.tsx` | Style selector and `ACTIVE_STICKER_STYLE` (proposal: `detailed`) |
| `stickers.html`, `src/features/stickers/dev/*` | Comparison page (gallery only) and option (b) sprite card |
| `src/assets/stickers/kenney/*.webp` + licence | Option (b) sprites, dev page only |
| `scripts/kenney-sprites/render.mjs` | One-off offline renderer (headless Chromium, repo three.js) |

## 2. Geometry (option a)
2:1 isometric (the map's angle). The facade is drawn flat in a 100 x 68 box and skewed with `matrix(1 0.5 0 1 18 40)`; the side wall uses `matrix(1 -0.5 0 1 118 90)`. The roof, side wall and pavement are polygons. The side wall is shaded (wall tone mixed towards Bix shadow violet) with a category-tinted lower band; the pavement uses the map corridor tone `#E7C3A5`. The window has a warm gradient, a per-category display clipped to the glass, lights (pendants, string or spots) and two glare strips.

## 3. Variety
`pick(hash32(id), salt, n)` gives an independent integer per trait so traits do not move together. Traits: sign shape (5), awning (none, stripes, scallop), stripe count (3 to 5), door (single, double, arched), door side, lights (4), plants (4), prop (6), trim colour (6), wall tone (4), pillars (2). Display colours also rotate by `hash % 97`.

## 4. Sizes and names
Large 240px wide (name on the sign for flat, isometric and detailed), medium 132px, small 48px tall. Where a sign would be too small the name moves to a chip (FR7). The badge keeps its name on a ribbon (large, medium) or beside the disc (small).

## 5. Category mapping
fashion and accessories-jewellery use the fashion pink; footwear-sports blue; beauty peach; electronics periwinkle; home-gifts, supermarket and books-stationery use home yellow; food-beverage coral; toys-entertainment and cinema lilac; services mint. Icons: Shirt, Gem, Footprints, Sparkles, Smartphone, Gift, ShoppingBasket, BookOpen, Coffee, Puzzle, Clapperboard, Glasses. The table is in `sticker-model.ts` and a test keeps the hex values equal to `tokens.css`.

## 6. Option (b) finding
The City Kit Commercial buildings are multi-storey office and apartment blocks with no shopfront. Rendered at the map angle they read as grey towers that clash with the palette. They are kept on the page as an honest candidate, not as a recommendation.

## 7. Error handling
Unknown group: services fallback. Missing sprite folder: the card renders without an image. No runtime failure paths (static SVG).
