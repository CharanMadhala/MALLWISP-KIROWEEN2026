# 0020: S5 discovery and selection choices
Date: 2 December 2026. Sprint S5 (`s5-discovery`), roadmap I-08. Status: accepted by the owner when the spec was approved.

## Decisions
1. **One combined spec approval.** Requirements, design and tasks were approved together, then built without stops (as in S4).
2. **One chosen destination per list item.** Any number of products (up to 4 at a time) can be compared for an item, but choosing a second product replaces the first, and a choice can be removed. Unchosen alternatives are never routed. Several destinations per item (owner option B) was considered and rejected to keep the route and the S8 checklist simple.
3. **Unmatched items do not block.** Continue needs at least one chosen product. Items with no match, or no choice, are listed under the bar ("These items will not be routed: ...") and stay on the list.
4. **Two items from one store make one stop.** The tile shows "Same store as <item>" and the bar counts the store once. `stopsFromChoices` merges them in order of first appearance.
5. **Grading and order are deterministic, no AI.** A product is `exact`, `different-brand`, `approximate` or `over-budget` (several can apply; the strongest is the badge: over-budget, different-brand, approximate, exact). Exact products come first, then different-brand and approximate, then over-budget, under every sort. Inside a group: preferred brand, more requested attributes matched, lower price, product id (so the order never changes between renders). A requested attribute the product does not list is neutral; one it lists with another value makes the product approximate.
6. **Sort options follow the approved preview:** Best match, Price, Brand (the requirements draft said Floor; the preview wins, decision 0007).
7. **`unknown` (manual) items match by name.** Words of three or more letters in the item name are looked for in the product name, brand, model and keywords. They are always flagged "Approximate match". `unsupported` items have no candidates.
8. **Session schema version 3** adds `chosenProducts` (item id to product id, at most 20). Version 2 sessions are discarded with the existing notice. Any change to the list (edit, add, remove, replace) clears every choice together with the journey from `list` on, so a stale choice can never reach routing. A saved choice whose product is not in the catalogue is removed on load with a one-line notice (`pruneChoices`).
9. **Compare selections are screen state** and are not saved. Switching items clears them.
10. **Catalogue loading.** `products.json` and `stores.json` are loaded on demand as separate chunks (about 14 KB gzipped together), validated with a Zod schema at the client boundary, and joined; a product without a store is dropped.
11. **Picture placeholders** copy the preview's dashed lilac "Picture" box until real product imagery (F-04).
12. **Out of scope and moved:** taxonomy wiring of `extract.mts` and the live AI check are roadmap task I-17 in S6.

## Hand-off to S6
`stopsFromChoices(items, chosenProducts, catalogue)` returns the chosen stores with floor and item ids; S6 resolves entrances through the graph.
