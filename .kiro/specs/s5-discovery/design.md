# S5 Design: Product Discovery and Selection (Screen 4)
Roadmap: I-08. Mode: Initial. Requirements: `requirements.md` (section numbers are cited as R x.y).

## 1. Visual source (locked, copy never link)
| Screen | Preview to rebuild | Check at |
|---|---|---|
| 4 Discovery | `design/previews/04-discover.html`, option C "minimal tile" (decision 0005) | 390px and 1280px |

Tokens and classes come from `src/ui/tokens.css` and the shared components in `src/ui/` (Button, Card, Chip, Badge, Checkbox, RadioGroup, Tabs, Notice, Loader, Tile, BixSprite, Icon, Sheet, Tooltip). Page-specific styles live in CSS Modules next to the screen. Nothing is imported from `design/`. Task 1 reads the preview's states and records them in the verification report; the design below assumes the preview shows: normal, no match, many results, compare view, and error. If the preview has fewer states, the missing ones reuse the shared Notice and empty card patterns from Screen 3 and the difference is recorded, not silently invented.

## 2. Files
```
src/domain/discovery/        types.ts, candidates.ts, grade.ts, order.ts, explain.ts, stops.ts,
                             index.ts, *.test.ts                                   // pure TS
src/features/discover/       DiscoverScreen.tsx (+css), use-discovery.ts (screen state hook),
                             ItemTabs.tsx, ProductTile.tsx, CompareView.tsx, ActionBar.tsx,
                             NoMatchCard.tsx, catalogue.ts (lazy loader + join), format.ts, *.test.ts(x)
src/app/                     session-schema.ts, session-store.ts, routes.tsx (edits)
```
`src/domain/discovery` has no React, DOM or server imports (existing boundary tests apply). `src/features/discover` imports only the domain, the session store and `src/ui`. It never imports from `src/server` or from `design/`.

## 3. Domain types (`src/domain/discovery/types.ts`)
```ts
export type Grade = 'exact' | 'different-brand' | 'approximate' | 'over-budget';
export interface CatalogueProduct {      // from products.json
  id: string; name: string; brand: string; model?: string;
  category: string; subcategory?: string;
  attributes: Record<string, string>;
  priceInr: number; storeId: string; floor: string;
  illustration: string; keywords: string[];
}
export interface CatalogueStore { id: string; name: string; floor: string; category: string }
export interface Catalogue { products: CatalogueProduct[]; stores: Map<string, CatalogueStore> }
export interface ProductMatch {
  product: CatalogueProduct; store: CatalogueStore;
  grades: Grade[];             // all that apply, never empty (exact alone when nothing else applies)
  badge: Grade;                // strongest: over-budget > different-brand > approximate > exact
  matchedAttributes: string[]; // attribute keys the product satisfies
  reason: string;              // template text, no AI
}
export type SortKey = 'best' | 'price' | 'floor';
```
`Catalogue` is built by `catalogue.ts`: products whose `storeId` is missing from `stores` are dropped (R 4.15). The loader validates the JSON with the existing `data/schemas` Zod schemas, so a corrupt file produces the error state, not bad tiles.

## 4. Matching rules (R 4.10 to 4.15)
`candidates(item, catalogue)`:
1. `item.category === 'unsupported'` returns `[]`.
2. A known taxonomy category returns every product with the same `category`.
3. `unknown` returns products where at least one lower-case word (length 3 or more) of the item name appears in the product name, brand, model or keywords. Every result carries `approximate`.

`gradeProduct(item, product)` returns flags:
- `over-budget` when `item.budgetRupees` is set and `product.priceInr` is greater.
- `different-brand` when `item.brands` is non-empty and the product brand is not in it (case-insensitive).
- `approximate` when `item.subcategory` is set and differs, or any requested `item.attributes` key exists on the product with a different value, or the item is `unknown`.
- `exact` only when none of the above applies.
`badge` is the strongest flag in the order given in R 4.11.

`orderMatches(matches, sort)`:
- Group rank: exact 0, different-brand and approximate 1, over-budget 2. The group always orders first.
- Within a group for `best`: preferred brand first, then more `matchedAttributes`, then lower price, then product id.
- For `price`: price ascending, then id. For `floor`: floor order LGF, UGF, FF, SF, TF (from `floors.json` order), then price, then id.
- The comparator is total and stateless, so renders never reorder.

`explain(item, match)` builds a sentence from fixed templates: category line, brand line (only when a brand was requested), attribute line (only for requested attributes), budget line (only when a budget was set). Prices use `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

`stopsFromChoices(list, chosen, catalogue)` returns `{ stops: { storeId, floor, itemIds[], productIds[] }[], unrouted: ShoppingItem[] }`. Stops are ordered by first appearance in the list. A chosen id that no longer maps to a list item or catalogue product is ignored. This is the hand-off function for S6.

## 5. Session changes (R 6.1)
`session-schema.ts`: `SCHEMA_VERSION = 3`; the strict schema adds `chosenProducts: z.record(itemIdRegex, productIdRegex)` with at most 20 entries. Product id pattern `^PR-[A-Z]+-\d{4}$`. `emptySession()` gives `{}`.
`session-store.ts` adds:
- `chosenProducts: Readonly<Record<string, string>>`.
- `chooseProduct(itemId, productId)`: sets (replaces) the choice for that item; completed steps are cut back to `discover` (`truncateFrom(..., 'discover')`) so later steps are stale-free.
- `clearChoice(itemId)`: removes the entry with the same truncation.
- `pruneChoices(validItemIds: string[], validProductIds: Set<string>)`: removes entries whose item or product no longer exists. No truncation when nothing was removed.
- `removeItem`, `setShoppingList` and `reset` also drop choices for items that no longer exist.
- `setShoppingList`/`updateItem` keep their existing truncation from `list`, which already clears `discover`.
- The save and change detection include `chosenProducts`. The restore-discard notice text stays unchanged.
- `continueFromDiscovery()`: marks `discover` complete only when at least one choice exists. Returns whether it did.
Existing tests and Playwright files that write `schemaVersion: 2` sessions are updated.

## 6. Screen behaviour
`use-discovery.ts` holds screen state: selected item id, sort key, compare set (max 4, array of product ids), compare view open, expanded detail ids, show-more count per item. It derives `matches` for the selected item from `candidates` then `gradeProduct` then `orderMatches` with `useMemo`, keyed by item, sort and catalogue.

Catalogue loading: `catalogue.ts` exposes `loadCatalogue(): Promise<Catalogue>` using dynamic `import()` of the two JSON files, so the catalogue lands in a separate chunk and the initial JavaScript budget is unaffected (200 KB gzipped). It caches the promise. The screen shows the Loader while it resolves and the error Notice with "Try again" if it rejects or fails validation. On first load the screen calls `pruneChoices` once the catalogue is ready.

Components:
- `ItemTabs`: uses the shared `Tabs` (arrow keys, `aria-selected`). Each tab has the item name and a status icon plus hidden text: "Chosen", "No match", or nothing.
- `ProductTile`: a `Card` that is not interactive as a whole. It contains the Details disclosure (`aria-expanded`), the compare `Checkbox` rendered as an icon toggle with an accessible name "Compare <product>", and a `Button` for Choose. No press component is nested in another press component (design system rule).
- `CompareView`: a `Sheet` on phones (bottom) and a panel above the grid on laptop. Table with one column per product; each column ends with Choose. Rows are the union of attribute keys for the compared products; a row where all values are equal is shown normally, a differing row gets the soft highlight plus a "Differs" text hint (not colour alone).
- `ActionBar`: sticky bar with counts (`N of M items chosen`, `K stores`), Back, Compare, Continue. The unrouted-items note appears above the bar text when Continue is enabled with unchosen items.
- `NoMatchCard`: Bix confused (light surface) and the two actions "Edit my list" (navigates to `/list`, which un-confirms nothing until an edit) and "Skip this item" (marks the tab as skipped in screen state only; the item stays on the list and is simply not chosen).

Navigation: Continue calls `continueFromDiscovery()` and navigates to `/start`. Back navigates to `/list`. If the shopping list is empty or the list step is not complete, the existing guard redirects before the screen renders.

Same-store grouping (R 4.18): `stopsFromChoices` runs on every change; a tile shows "Same store as <other item>" when another item's chosen product shares its `storeId`.

## 7. Routes
`routes.tsx` adds `'/discover': () => <DiscoverScreen />` to `SCREENS`. The Discover route-table entry already exists and uses the night header. `DiscoverScreen` is imported normally (small); only the catalogue JSON is lazy.

## 8. Accessibility and motion
Tab panel uses `role="tabpanel"` labelled by the tab. Choose and Remove choice buttons have names that include the product ("Choose Nike Revolution 7 for running shoes"). A polite live region announces "Chosen: ...", "Choice removed", "Compare list full (4 products)". Focus returns to the toggle that opened a sheet when it closes. The chosen state uses a check icon and the word "Chosen". Reduced motion collapses the details unfold and sheet transitions.

## 9. Error and edge handling (R 8)
Catalogue error state (R 4.7); no candidates give `NoMatchCard`; all-over-budget items show tiles in the last group with the badge; fifth compare is refused with the live-region message and an inline hint; a stored product id not in the catalogue is removed by `pruneChoices` and a one-line Notice "A saved choice is no longer in the catalogue" is shown once; long names use wrapping and `min-width: 0` so nothing overflows at 390px.

## 10. Tests
Unit (Vitest), with the real `products.json`, `stores.json` and `categories.json`:
- Candidates by category, `unsupported` empty, `unknown` by name.
- Grading flags and badge for brand, budget, subcategory, attribute.
- Ordering: the demo list's running-shoe order (Nike and Adidas exact first, other brands next, over-budget last), stability across calls and shuffled input, tie-break by id, `price` and `floor` sorts keep group order.
- Explanation templates (no budget, no brand cases).
- `stopsFromChoices`: same-store merge, ignored stale ids, unrouted list, order of first appearance.
- Store: schema v3 round trip; v2 discarded; `chooseProduct` replaces; `clearChoice`; `pruneChoices`; list edit clears choices and `discover`; `reset`.
- Catalogue loader: drops products with missing stores; invalid data rejects.
- Every product id in the demo scenarios matches an existing catalogue product (R 9.9).

Component tests (Testing Library): tabs and arrow keys; tile Details toggle; compare limit of 4; compare view columns; Choose replace and clear; bar counts and disabled Continue; no-match card; error Notice and retry; "Same store" badge.

Playwright (mobile 390x844 and desktop 1280x800; console errors fail the test): load the demo list, open Screen 4, check running-shoe order, compare two products, choose one, choose a shirt, continue to `/start`; reload on Screen 4 and see the choices; edit the list and see the choices gone; no-match item skip. Visual comparison with the preview at both widths, screenshots in the report.

## 11. Risks
- The preview may not show every state listed in R 4. Mitigation: task 1 audits it; additions reuse shared patterns and are listed in the report.
- Catalogue size in the bundle: lazy chunk; measure in task 5 and report gzip size.
- `unknown` name matching can look noisy. It is flagged Approximate and ranked after exact items, and is only used for manual entries.
