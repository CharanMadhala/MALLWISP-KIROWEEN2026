# 07 - Hollow Moon Mall Data Blueprint (PROPOSED - pending owner approval)

Feeds `mall-data.md` (blueprint) and `dataset-engineering.md` (rules). No JSON dataset may be generated until the owner approves this blueprint. This file defines structure and scope; the full store roster is produced in the dataset sprint under the dataset-engineering approval gates.

## 1. Identity

- Name: **Hollow Moon Mall**. Fictional. Layout inspired by the floor plans of a real Bengaluru mall (`raw_references/mall_layout/...Knowledge Base.md`), which is a reference and never appears in the interface.
- Real brand names are used as plain text only, with no logos. Every store and price carries the label "Prototype data, not affiliated with any real mall or brand".
- Nike and Adidas stores are added to support the demo scenario.

## 2. Floors (five)

| Code | Display name | Character (from the layout reference) |
|---|---|---|
| LGF | Lower Ground | Hypermarket, electronics, small food outlets, west entrance lobby, parking link |
| UGF | Upper Ground | Main entrance, anchor fashion stores, beauty, jewellery, cafes |
| FF | First Floor | Fashion and footwear, bridge across two atrium voids |
| SF | Second Floor | Family, ethnic wear, home, accessories |
| TF | Third Floor | Food court (about 20 outlets) and Cinepolis theatre lobby |

Central atrium with escalators on both sides runs LGF to TF. Lift lobbies sit at the same plan positions on every floor (west and east clusters). Fire stairs at four corner cores.

## 3. Scale targets

- 60 to 70 stores and kiosks in total.
- 150 to 250 catalogue products.
- About 5 to 8 landmarks per floor beyond stores (lifts, escalators, stairs, toilets, seating, fire exits, entrances, food court).
- Enough alternatives per demo category (running shoes, formal shirts, gift items) to demonstrate comparison and ordering.

## 4. Identifier schemes

| Entity | Format | Example |
|---|---|---|
| Floor | `LGF`, `UGF`, `FF`, `SF`, `TF` | `FF` |
| Store | `ST-{floor}-{nnn}` | `ST-FF-012` |
| Landmark (non-store) | `LM-{floor}-{type}-{nn}` | `LM-UGF-LIFT-02` |
| Pillar | `LM-{floor}-P-{col}{row}`, col A to H, row 1 to 14 | `LM-LGF-P-B12` |
| Graph node | `{floor}-N{nn}` | `UGF-N018` |
| Product | `PR-{category}-{nnnn}` | `PR-SHOE-0007` |

IDs are stable, never reused, and shared by the map and the routing graph.

## 5. Pillar grid

Each floor has a column-row pillar grid (A to H west to east, 1 to 14 north to south) overlaid on the schematic plan. Pillar landmarks exist only where a pillar sits in the plan, and each maps to the nearest walkable node. Pillar IDs are demo data created for this project (the reference mall's pillar numbers are unknown).

## 6. Data domains

1. Mall and floor metadata and map dimensions.
2. Stores: name, category, subcategory, floor, entrance node, footprint polygon, keywords.
3. Products: name, brand, model, category, subcategory, attributes (material, style, size, colour), demo price or range, store, floor, illustration reference.
4. Landmarks and aliases (for natural-language resolution).
5. Facilities: lifts, escalators, stairs, toilets, seating, food, fire exits.
6. Navigation graph: nodes, edges with weights, floor connectors with type (lift, escalator, stairs) and costs.
7. Scenarios and test fixtures: demo journey, ambiguous inputs, disconnected graph sample, unsupported requests.

## 7. Demo scenario coverage (must be satisfiable)

- Running shoes under 4,000 rupees with Nike and Adidas stores (plus at least two other footwear brands for comparison).
- A formal office shirt with several brands and materials.
- A birthday gift under 2,000 rupees with varied options across floors.
- A start location expressed as a pillar (for example "basement near pillar B12" maps to an LGF pillar).
- At least one multi-floor route and one facility stop.

## 8. Validation (see dataset-engineering rules)

Schema compliance, unique IDs, no broken references, every store and landmark has a valid entrance node, graph connected for supported journeys, floor connectors valid, store-product integrity, feature coverage. Write a validation script (`npm run validate:data`) used by the `validate-dataset-on-change` hook.

## 9. Open items for approval

- Final store roster per floor.
- Which categories and attributes the catalogue supports.
- Total product count within the target range.
- Visual footprint polygons (schematic, independently created).
