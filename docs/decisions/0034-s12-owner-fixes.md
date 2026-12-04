# 0034: S12 owner fixes (testing round on the feature branch)

Date: 4 December 2026. Status: accepted (owner answers in chat, rounds 1 to 3). Branch `feature/s12-owner-fixes`; merged to `main` only after the owner checks it on localhost and a phone.

## Round 1 and 2 (choices, discovery, store visits, planning)

| Topic | Choice |
|---|---|
| Several products per item | Session schema v7: `chosenProducts: Record<itemId, productId[]>`, at most 8 (`MAX_CHOICES_PER_ITEM`). Older saved sessions are discarded with a notice (no migration). Switch store on the route replaces the item's choice |
| Bought at one store | `NavigationSchema.purchasedAt`: later stores show "Already bought at X, skip it" |
| Price sort | Strictly low to high across all match groups; "Best match" and "Brand" keep the group order |
| Demo sentence | Answered on the device (`isDemoPrompt`), never sent to the AI. Client AI timeouts are 12 s |
| Clarification answers | `mergeClarified` keeps earlier brands, budget and attributes; errors show as a notice |
| Planning scene | Scene A locked: Bix bobs beside the stops with a speech bubble. Scenes B and C and the old lane were rejected |
| Product pictures | Original SVG illustrations (`ProductArt`, lazy). Lucide tiles, stock photos and AI images were rejected |
| Maps | Other floors are not shown see-through (`floorMode="active-only"`) |
| Discover warning | Items without a store ask first: Cancel, "Yes, continue" and "Choose for <first item>". Pending tabs get a yellow dot once something is chosen |
| Store leave pop-up | Appears whenever an item for the store is unticked; it is a checklist; Continue or Finish saves the ticks |
| Example chips | Pressing a selected chip again clears the text (Describe) and the found result (Start point) |

## Round 3 (stores, restaurants, facility stickers)

| Topic | Choice |
|---|---|
| Store items | A list item can name a store (`storeId`, optional, so v7 sessions still load). A store that sells demo products becomes "Items from <store>": Discover shows only that store's products. A restaurant or a store without products becomes "Visit: <store>": a fixed stop, already chosen in Discover, ticked as "Visited" on the store page and listed under "Visited" on Done |
| Add an item pop-up | Two new first-step choices: **Restaurant** (meal places by floor) and **Pick a store** (every store, lowest floor first) |
| Restaurants | `restaurant: true` in `stores.json` on ten meal places: the four LGF outlets, Spice Terrace Restaurant (SF), Fox Hollow Microbrewery and four TF food-court meal outlets. Cafes, kiosks and dessert shops stay under Refreshments |
| Example trip | A chip "Example trip: 5 stores" on Describe opens a checklist, lowest floor first: Giftwala (LGF), Skin Ritual (UGF), Nike Store (FF), Spice Terrace Restaurant (SF), Game Zone Arcade (TF). It fills the list without the AI |
| Restaurant stop in navigation | "Add a stop on the way" gets a Restaurant choice: a list by floor with the minutes each adds; the picked one becomes the next stop (an extra stop, like a facility). Refreshments, washroom and seating still pick the nearest one |
| Facility stickers | Original sticker art for washroom, seating, refreshments and restaurant (`src/ui/FacilitySticker`), one shape list drawn as SVG in the UI and on canvas for the 3D map markers (the CSP forbids SVG images). Used on map markers, the filter chips, the stop sheet and the "Stop reached" card. Lifts, stairs, entrances and fire exits keep their Lucide glyphs |
| Start point AI note | The Describe page note (shared `AiNote`) is shown above "Describe where you are": the AI is used only for typed sentences; the examples, the search and the map do not use it (a unit test checks every example resolves without an AI call) |
| Bundle budget | The navigation, store and done screens load on demand (route-level `lazy`), so initial JS fell from 203 KB to about 187 KB gzip (budget 200) |

## Merge

Merged to `main` as a fast-forward on 4 December 2026 (one push, one production deploy). The steering files `product.md`, `design-system-screens.md`, `engineering-practices.md` and `mall-data.md` carry short S12 notes that point here. The feature branch is kept until the live site is checked.

## Consequences

- Visit-only items have no product, so `ChosenStop.productIds` holds `null` for them; code reading products per stop must handle it.
- The Netlify AI Gateway remains the AI path until the owner adds a new Gemini key (decision 0033).
