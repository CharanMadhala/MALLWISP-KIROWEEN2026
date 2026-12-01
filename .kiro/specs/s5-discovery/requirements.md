Roadmap: I-08
Mode: Initial
# S5 Requirements: Product Discovery and Selection (Screen 4)

## 1. Objective
Replace the Screen 4 placeholder with the locked design. For each confirmed list item the shopper sees real catalogue products ranked by deterministic matching, can compare several of them, and explicitly chooses one product (and so one store) per item. The chosen products are saved in the session for location and route planning (S6).

## 2. User problem
The shopper has a confirmed list ("running shoes under 4,000, a formal shirt, a birthday gift") and needs to see which stores in the mall sell something suitable, compare a few alternatives (for example Nike against Converse), and decide where to go. Nothing may be invented, and nothing is routed unless the shopper chose it.

## 3. Owner decisions that shape this sprint (1 and 2 December 2026)
1. Screen 4 is rebuilt from `design/previews/04-discover.html`, option C "minimal tile" (decisions 0005, 0007, 0009). No new design.
2. **One chosen destination per list item.** Comparison may include any number of products for an item, but choosing a second product for the same item replaces the first. The choice can be cleared.
3. The shopper may continue with some items unmatched or unchosen. Continue needs at least one chosen destination.
4. Two items chosen from the same store become one stop. The tile shows a small "Same store as <item>" badge.
5. Approximate matches (different brand, over budget) are shown, ranked below exact matches and flagged with a badge. Over-budget products are shown, ranked last.
6. The taxonomy wiring of `extract.mts` and the live AI check are **not** in this sprint. They are roadmap task I-17 in S6.
7. No git commits and no push by Kiro. The owner commits.
8. No AI is used in this sprint. Matching, ordering and explanations are deterministic.
9. Roadmap tick for I-08 only after validation passes.

Assumptions Kiro makes (stated so they can be corrected at approval):
- A. Compare selections are screen state and are not persisted. The chosen products are persisted.
- B. A product is identified by its catalogue id. The session stores `itemId` to `productId` pairs and derives store and floor from the catalogue on use. It never stores copied product data.
- C. Compare is limited to 4 products at a time, so the side-by-side view fits on a phone with horizontal scroll.
- D. "Match by name" for `unknown` category items (manual entries) uses lower-case word matching against product name, brand, model and keywords. They are always flagged "Approximate match".
- E. Editing the list after Confirm already clears everything after it (S4 rule 3.8), so stale choices are cleared by the existing journey truncation. The chosen map also drops entries whose item no longer exists.

## 4. Functional requirements

### Layout and states (Screen 4)
4.1 Layout as in the preview: item tabs (one per list item, with a chosen check or a "no match" marker), sort radios, a grid of minimal product tiles (2 per row on phones, 4 on laptop), and a compact sticky bar with compare and chosen counts and Back, Compare and Continue actions. On phones Back and Compare become icon buttons.
4.2 Each tile shows: small illustration (category illustration, F-04 replaces it later), product name, demo price with the "Demo price" label, floor code and store name, one match badge (Exact match, Different brand, Over budget, Approximate match), a Details toggle, an icon-only compare toggle with a text label for assistive technology, and a Choose button.
4.3 Details unfolds the attributes and the templated match reason, for example "Matches running shoes. Brand Nike was requested. Demo price is within your 4,000 rupee budget."
4.4 The first item with products is selected on arrival. Selecting a tab shows that item's products. The item's requirement summary (budget, brands, use) is shown above the grid.
4.5 Loading state: matching is local and instant, so only a short skeleton or loader is shown if the catalogue is not ready.
4.6 No-match state: the card "No matching demonstration catalogue entry was found" with Bix confused, the item name, and next actions "Edit my list" and "Skip this item". Real alternatives are shown only if they exist in the catalogue under approximate rules.
4.7 Error state: if the catalogue fails to load or validate, a Notice with "Try again" and "Back to my list". The shopper's chosen products and list are not lost.
4.8 Many results: the grid shows the first 12 products with "Show more". Order is stable.
4.9 Unmatched items are not routed. They stay on the list and appear in the S12 "Still on your list" summary later.

### Matching and ordering (deterministic, in `src/domain`)
4.10 Candidate selection: a product is a candidate for an item when its category equals the item's category; when the item has a subcategory or attributes, those narrow the exact set but do not exclude other products of the same category (they become approximate). Items with category `unsupported` produce no candidates. Items with `unknown` category use rule D.
4.11 Match grade per product: `exact` (category matches, requested brand matches or no brand requested, every requested attribute matches, within budget or no budget), `different-brand`, `over-budget`, `approximate` (an attribute differs or a name-only match). A product can carry several flags. The badge shows the strongest one in this order: over-budget, different-brand, approximate, exact.
4.12 Default order: exact first; then different-brand and approximate; then over-budget last. Within a group: preferred brand first, then more requested attributes matched, then lower price, then product id (stable, so the order never changes between renders).
4.13 Sort radios on the screen: Best match (default), Price, Brand (decision 0020 and the approved preview). Price and Brand sort inside the same grade groups unless the shopper picks them, in which case the grade still orders groups (exact before approximate before over budget) and the chosen sort orders within each group.
4.14 Explanations are templates that name only facts from the item and the product. No AI text.
4.15 No product, brand, store or floor is ever fabricated. Every tile comes from `products.json` and joins to `stores.json` by `storeId`. A product whose store is missing is dropped and reported by the validator tests, not shown.

### Compare and choose
4.16 Compare toggles add or remove a product (up to 4). The Compare button opens the comparison view (side by side on laptop, horizontally scrollable on phones) showing name, brand, price (demo), store, floor, and each category attribute, with differences visible. Each column has the Choose button. Closing returns to the grid with selections kept.
4.17 Choose is a separate, explicit action. Choosing marks the tile "Chosen" (with a check icon and text, not colour alone) and replaces any earlier choice for that item. Choosing again on the chosen tile clears it ("Remove choice").
4.18 Same-store grouping: when two items have chosen products from the same store, the stop count in the bar counts that store once, and both tiles show "Same store as <other item>".
4.19 The bar shows "N of M items chosen" and "K stores". Continue is disabled with the reason "Choose at least one store to continue" until one product is chosen. Continue marks Discover complete and opens `/start`. Continue with some items unchosen shows an inline note "These items will not be routed: ..." listing them. No dialog.
4.20 Back returns to `/list` with the list kept. Returning to Screen 4 later restores the chosen products. Changing the list and reconfirming clears all later steps (existing rule); stale choices are dropped.
4.21 Only chosen products reach routing. Unchosen alternatives are never routed.

## 5. Non-functional requirements
5.1 The header follows `route-table.ts` (Discover uses the night header, decision 0008).
5.2 Touch targets at least 44px; visible focus; no colour-only status; `prefers-reduced-motion` honoured; contrast per `design-system.md`. Tabs use arrow keys and `aria-selected`; the details toggle uses `aria-expanded`.
5.3 No secrets, no network calls, no new dependencies. Text is rendered as text only. The persisted session is Zod-validated on restore.
5.4 Matches the preview at 390px and 1280px. No import from `design/`. Fonts self-hosted, Lucide from the npm package. Prices formatted with `Intl.NumberFormat('en-IN')` as rupees.
5.5 Bix poses: confused for no match (light surface only), resting in empty states. Use `BixSprite` with the right `surface`.
5.6 Matching for the full list (up to 20 items, 219 products) runs in well under 50 ms in the browser.
5.7 Honesty labels stay visible: "Demo price" on every tile, footer labels as in the shell.

## 6. Data requirements
6.1 Session adds `chosenProducts: Record<itemId, productId>` (max 20 entries). Strict schema, `schemaVersion` 3. Older saved sessions are discarded with the existing notice. `selectedStoreId` stays as is until S6 and is not used here.
6.2 New domain module `src/domain/discovery/` with pure TypeScript: candidate selection, grading, ordering, explanations, same-store grouping, `stopsFromChoices`. No React, DOM or network imports.
6.3 A repository function reads the catalogue (products joined to stores and categories) through the existing data-access pattern, validated against the schemas. The catalogue is bundled static JSON, so no network call is needed.
6.4 Matching output type: `{ product, store, grades[], badge, reason, matchedAttributes[] }`.

## 7. AI responsibilities
None in this sprint. AI must not decide matching, ordering or destinations (`ai-and-data-integrity.md`). Items arrive already validated by S4.

## 8. Edge cases
Item with no products; item with `unsupported` category; manual `unknown` item with no name match; a budget below every price (all over budget); several products at the same price (stable tie-break by id); two items from the same store; a choice for an item that was since removed; compare list with 5th product (blocked with a message); catalogue with a product whose store is missing; duplicate item names; very long product names (wrap, no overflow at 390px); storage unavailable; a reload on Screen 4 (choices restored); a stored choice whose product id no longer exists (dropped on restore with the existing notice, not a crash).

## 9. Acceptance criteria
9.1 For the demo list, running shoes show Nike and Adidas first (exact, within 4,000), other brands after (different brand), over-budget products last; the order is identical on every render.
9.2 Changing a brand or attribute preference on the list changes the order on this screen. Brand and attribute preferences are covered by unit tests with the real catalogue.
9.3 Comparison shows 2 to 4 products side by side with correct attributes; a fifth is refused with a message.
9.4 Choosing a second product for an item replaces the first; Remove choice clears it; the bar counts update.
9.5 Two items chosen from one store give one stop in the bar and the "Same store" badge on both tiles.
9.6 An item with no match shows the no-match state, can be skipped, and does not block Continue when another item is chosen. Continue is disabled with no choices.
9.7 Chosen products survive a reload; editing the list after Confirm clears them.
9.8 `/start` is not reachable without Continue (existing guard).
9.9 No fabricated store or product: every tile id exists in the catalogue (test over all items in the demo scenarios).
9.10 Screen matches the preview at 390px and 1280px. No console errors. `ci:build` and the Playwright suite pass on Node 24. No live model call.

## 10. Dependencies and hand-off
Depends on I-03 (catalogue, taxonomy), I-07 (confirmed list, `unknown` category rule), I-02 (shell, router, session): all verified.
Hand-off to S6: `stopsFromChoices` returns the chosen stores, their floors and the items to buy at each; S6 resolves entrances through the graph. I-17 (taxonomy wiring and live AI check) is scheduled in S6.

## 11. Out of scope
Location resolution, route, planning animation, store checklist; AI calls; product imagery (F-04); stock or availability (never live); multiple destinations per item; any deploy; commits.
