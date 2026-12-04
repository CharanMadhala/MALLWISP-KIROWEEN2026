---
inclusion: auto
name: mall-data
description: Hollow Moon Mall blueprint: five floors, floor character, ID schemes, pillar grid, facility and connector plan, store and category plan, product attribute plan, scale targets, data domains and demo coverage. Use when creating or changing mall, store, landmark, facility, product or navigation graph data, or when code depends on mall IDs.
---

# Hollow Moon Mall Data Blueprint

**Status: APPROVED by the owner on 1 December 2026** (with the departure that products store `storeId` and `floor` only, not an entrance node; decision 0015). Original rule: do not generate a JSON dataset until the owner approves this blueprint (workflow in `dataset-engineering.md`). Locked source: `raw_references/locked_decisions/07-mall-data-blueprint.md`. All data is prototype data.

## 1. Identity, provenance and labels

- **Hollow Moon Mall** is fictional. Its layout is inspired by the floor plans of a real Bengaluru mall summarised in the Mall Knowledge Base `.md` (and `.docx` copy) inside `raw_references/mall_layout/`. That mall is a **layout reference only** and is never named in the UI or presented as the demo mall. The plans were revised in Feb 2024, some store names are marked uncertain, and the Terrace plan was not provided, so none of it is treated as fact about Hollow Moon Mall.
- Real brand names are plain text only, no logos. Nike and Adidas stores are added for the demo scenario.
- UI labels: "Prototype data, not affiliated with any real mall or brand"; "Demo price"; "Schematic map, not an official floor plan".
- Provenance field on records: `layout-reference` (derived from the reference layout), `created-demo` (created for this project), `assumed` (needs approval).

## 2. Floors (five)

| Code | Display | Character and anchors (from the layout reference, adapted) |
|---|---|---|
| LGF | Lower Ground | Hypermarket and electronics anchors in the south; small food outlets and outdoor seating along the north; west entrance lobby, ramp and parking link; central atrium with a green activity area and escalators on both sides |
| UGF | Upper Ground | Main entrance (south-centre); a second entry on the east; cross-shaped central passage with an activity zone and cafe at the centre; anchor fashion (Lifestyle, Westside, H&M style anchors); beauty and jewellery rows on the east passage; cafes; electronics boutiques |
| FF | First Floor | Bridge across two atrium voids; multiple fashion and footwear stores either side of the bridge; Zudio-style value fashion anchor; kiosks beside the voids |
| SF | Second Floor | Bridge and voids again; Trends-style family fashion anchor, Home Centre-style home anchor, ethnic wear, accessories, kids, a restaurant on the east; kiosks |
| TF | Third Floor | Food court (about 20 outlets and a large seating area), Cinepolis theatre lobby (east), a toy or entertainment anchor, microbrewery, kiosks |

Rules for the five floors: the central atrium escalator bank runs LGF to TF; lift lobbies share plan positions across floors (a west cluster near the parking structure and an east cluster along the east edge); four fire-stair cores sit at the corners (safety only, never routed); one or two public staircases sit beside the central atrium on every floor (routable); the west side of every floor connects to the parking structure; Terrace and floors above TF are not modelled. Basement parking floors are not modelled; the LGF west lobby provides the "basement" feel for demo phrases like "near pillar B12".

## 3. Scale targets

- 60 to 70 stores and kiosks in total across five floors.
- 150 to 250 catalogue products.
- About 5 to 8 non-store landmarks per floor beyond stores: lifts, escalators, stairs, toilets, seating areas, fire exits, entrances, food court, atrium, bridge.
- At least three plausible alternatives per demo category (running shoes, formal shirts, gifts) so comparison and ordering are meaningful.

## 4. Identifier schemes (stable, never reused)

| Entity | Format | Example |
|---|---|---|
| Mall | `MALL-{slug}` | `MALL-HOLLOW-MOON` |
| Floor | `LGF`, `UGF`, `FF`, `SF`, `TF` | `FF` |
| Store | `ST-{floor}-{nnn}` | `ST-FF-012` |
| Kiosk | `KS-{floor}-{nn}` | `KS-SF-03` |
| Landmark (non-store) | `LM-{floor}-{type}-{nn}` with type in LIFT, ESC, STAIR (public staircase), FSTAIR (fire stair, never routed), WC, SEAT, FOOD, EXIT, ENT, ATRIUM, BRIDGE | `LM-UGF-LIFT-02` |
| Pillar | `LM-{floor}-P-{col}{row}`, col A-H (west to east), row 1-14 (north to south) | `LM-LGF-P-B12` |
| Graph node | `{floor}-N{nnn}` | `UGF-N018` |
| Graph edge | `E-{from}-{to}` | `E-UGF-N018-UGF-N019` |
| Floor connector | `CN-{type}-{nn}` with type LIFT, ESC, STAIR | `CN-ESC-01` |
| Product | `PR-{category}-{nnnn}` | `PR-SHOE-0007` |

The example IDs in the master plan (LM-B12, ST-101, F1-18) are illustrative only; use this scheme. The map and the routing graph share these IDs.

## 5. Pillar grid

Each floor has a pillar grid overlaid on the schematic plan: columns A to H west to east, rows 1 to 14 north to south (spacing in `floors.json`, coordinates as in section 6A). A pillar landmark exists only where a pillar sits in the plan, and each pillar maps to its nearest walkable node. Pillar IDs are demo data created for this project because the reference mall's pillar numbers are unknown. Aliases include forms like "pillar B12", "B12", "b-12". A text like "basement near pillar B12" resolves to LGF.

## 6. Facilities and connectors plan

| Facility | Plan |
|---|---|
| Lifts | Two clusters (west and east) with the same plan position on every floor; connector type LIFT between adjacent floors |
| Escalators | Central atrium banks on both sides of the voids connect adjacent floors; extra corner blocks on some floors; connector type ESC; direction metadata (up/down pairs) |
| Public stairs | One or two open staircases beside the central atrium on every floor; connector type STAIR; routable and used by the "stairs" preference |
| Fire stairs | Four corner cores; landmark type FSTAIR; shown as safety information only and **never** traversable by route logic, whatever the preference |
| Toilets | Men's and women's near the west on LGF, FF, SF, TF; UGF placement defined in the dataset |
| Seating | Atrium benches, food court seating, outdoor seating at LGF |
| Food and refreshments | LGF small outlets; UGF cafes and kiosks; TF food court; SF restaurant. Meal places carry `restaurant: true` in `stores.json` (ten stores, decision 0034) |
| Fire exits | Safety information only; never traversable by route logic |
| Entrances | LGF west lobby; UGF main entrance (south) and east entry; parking links |

Each connector records type, from node, to node, travel cost, and which preferences allow it.

## 6A. Coordinates, units and travel costs

- **Coordinates:** metres in a local plan system per floor. Origin at the floor's north-west corner; `x` increases eastward, `y` increases southward (matching pillar columns A-H and rows 1-14). All floors share the same origin so stacked floors align. Proposed floor extent about 140 m x 90 m; final values live in `floors.json`.
- **Heights (3D only):** floor-to-floor 5 m; wall height 3 m for shop partitions, 4 m for the outer shell.
- **Pillar spacing:** set per floor in `floors.json` so columns A-H span the width and rows 1-14 span the depth.
- **Routing weight is time in seconds.** Walking speed 1.2 m/s, so a corridor edge costs `length_m / 1.2`. Edge lengths are computed from node coordinates by the generator, never typed by hand.
- **Connector costs (proposed defaults, tuned in the routing spec I-04):**

| Connector | Cost per floor change | Notes |
|---|---|---|
| Escalator (ESC) | 35 s | Directional pairs (up and down) |
| Lift (LIFT) | 60 s wait per trip + 8 s per floor | Same shaft on every floor |
| Public stairs (STAIR) | 25 s | Atrium staircases only |

- **Transition preference:** the preferred connector type uses its normal cost; other types are multiplied by 3, so they are used only when clearly better or the only option. The route summary always shows which connectors are used.
- **Displayed values:** distance is walking metres (connectors add no horizontal distance), rounded to the nearest 10 m; time is the total route cost rounded up to whole minutes.

## 6B. Layout authoring and graph generation

Hand-writing about 70 store polygons and hundreds of nodes produces overlaps and unreachable paths. Instead:

1. **Author a compact layout file per floor** (`data/mall/hollow-moon/layout/{floor}.json`): store rectangles or simple polygons on a 1 m grid with an entrance point, corridor centre-lines as polylines, atrium voids, connector positions, facility points and pillar positions.
2. **A generator script** (`scripts/generate-graph`) builds from the layout: corridor nodes at polyline vertices and junctions, store and facility entrance nodes joined to the nearest corridor point, pillar landmarks joined to the nearest walkable node, edges with computed lengths, and floor connectors with the cost table above. Output: `graph.json` and `landmarks.json` (generated files are committed and never edited by hand).
3. **The validator** checks: no overlapping stores; every entrance touches a corridor; every node lies in walkable space; the graph is connected for supported journeys; connectors join matching positions on adjacent floors; fire stairs have no routable edges.
4. **The 3D map and the SVG fallback render from the same layout file**, so the picture and the routing always agree.

## 7. Store and category plan (to be confirmed)

Category groups: fashion (men, women, kids, ethnic, value fashion), footwear and sports, accessories and jewellery, beauty and personal care, electronics and gadgets, home and gifts, books and stationery, toys and entertainment, supermarket and grocery, food and beverage, services (salon, eyewear), cinema.

Indicative distribution (to be finalised in the dataset sprint):
- **LGF:** hypermarket, electronics, eyewear, accessories, small food outlets, outdoor seating.
- **UGF:** anchor fashion stores, jewellery, beauty, electronics boutiques, cafes, kiosks.
- **FF:** formal and casual menswear, footwear (Nike, Adidas, Puma, Skechers, Bata, Metro, Crocs style mix), innerwear, a value-fashion anchor.
- **SF:** family fashion, ethnic wear, home, kids, accessories, gift and decor, a restaurant.
- **TF:** food court outlets, theatre lobby, toys and entertainment, microbrewery.

The reference layout's store list (reference-mall knowledge base) may seed brand ideas but every record is created for this fictional mall and marked with provenance. The final roster needs owner approval.

## 8. Product catalogue plan

Each product entry includes: product ID; name; brand; model where applicable; category and subcategory; product image or illustration reference; attributes; demonstration price or range; store ID; floor ID; store entrance node.

**Attribute design (examples that must drive matching):**
- Footwear: type (running, formal, casual, sandals), brand, colour, size range, gender, material.
- Shirts: fit, collar style, material (cotton, linen, blend), occasion (office, casual, party), colour, brand.
- Gifts: occasion (birthday), recipient, price band, category (accessories, home decor, toys, beauty).
- Idols and decor: material (metal, wood, marble, clay, resin), design, size, style (supports the Ganesha example in `product.md`).
- Electronics accessories, beauty, home items as needed for variety.

Prices are demonstration prices or ranges in rupees. Availability is never live.

**Category taxonomy.** `categories.json` is the single list of category IDs (for example `footwear.running-shoes`, `apparel.formal-shirts`, `gifts.birthday`, `decor.idols`), their allowed attribute keys and values, and aliases. The AI extraction schema is generated from it, so the AI can only return known categories or `unsupported`. Every product must use a category and attributes from the taxonomy.

## 9. Data domains and files

1. Mall and floors (dimensions, display names, map extents).
2. Stores and kiosks (name, category, floor, entrance node, footprint polygon, keywords, provenance).
3. Products (attributes, demo price, store, floor, illustration reference, keywords).
4. Landmarks and aliases (pillars, facilities, entrances, store-based landmarks).
5. Navigation graph (nodes, weighted edges, floor connectors, checkpoint metadata).
6. Scenarios and test fixtures (demo journey, ambiguous inputs, disconnected graph sample, unsupported requests).

Suggested layout:
- `data/mall/hollow-moon/`: `mall.json`, `floors.json`, `layout/{floor}.json` (authored), `stores.json`, `categories.json` (taxonomy: category IDs, subcategories, allowed attribute keys and values, aliases), `products.json`, `landmarks.json` and `graph.json` (generated), `scenarios.json`.
- `data/schemas/`: Zod-derived JSON schemas.
- `data/fixtures/valid/`: test fixtures that must pass validation.
- `data/fixtures/invalid/`: intentionally broken fixtures (for example a disconnected graph). They are **excluded** from the default `validate:data` run and are used only by tests that expect failures.

## 10. Demo coverage the data must support

- Running shoes under 4,000 rupees with Nike and Adidas stores plus at least two other footwear brands for comparison and ordering.
- Formal office shirts across several brands and materials.
- Birthday gifts under 2,000 rupees across floors and categories.
- A pillar-based start (for example near pillar B12 on LGF) and an ambiguous start ("near the lift").
- At least one multi-floor route (for example LGF start to FF and SF stores).
- At least one facility stop (a cafe or washroom).
- An unsupported request (an item with no catalogue match).
- A duplicate or similar store name for clarification tests.
- A disconnected-graph fixture for error handling.

## 11. Validation and tooling

Follow `dataset-engineering.md`. Provide `npm run validate:data` covering schema, uniqueness, references, entrance nodes, connectivity, connectors, store-product integrity and scenario coverage; the `validate-dataset-on-change` hook runs it on data saves.

## 12. Open items for approval

Final store roster per floor; supported categories and attributes; total product count within the target range; schematic footprints and graph topology; wording of honesty labels.

## Related files and references

| File | Why it is referenced |
|---|---|
| `dataset-engineering.md` | Rules and approval workflow |
| `ai-and-data-integrity.md` | Validation of AI-produced IDs |
| `product.md` | Features that depend on this data |
| `design-system-screens.md` | Map and storefront visuals driven by this data |
| `engineering-standards.md` | Repository and validation code |
| `raw_references/locked_decisions/07-mall-data-blueprint.md` | Locked blueprint source |
| `raw_references/mall_layout/` | Layout reference (not shown in the UI) |
