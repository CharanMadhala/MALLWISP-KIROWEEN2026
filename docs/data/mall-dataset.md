# Hollow Moon Mall dataset

Audience: developers who read or change the mall data. Status: structure built in sprint S1 (roadmap I-03); the roster, catalogue and taxonomy are **PROPOSED and awaiting owner approval** (`docs/data/s1-roster-proposal.md`). All data is prototype data for a fictional mall. Prices are demo prices.

## Files (`data/mall/hollow-moon/`)

| File | Kind | Content |
|---|---|---|
| `mall.json` | authored | Identity, currency, honesty labels |
| `floors.json` | authored | Five floors, 140 x 90 m extent, heights, pillar grid A to H by 1 to 14 |
| `layout/{LGF,UGF,FF,SF,TF}.json` | authored | Corridors, voids, gardens, fire cores, store and kiosk rectangles with entrances, non-store landmarks, pillars |
| `stores.json` | authored (proposed) | 66 stores and kiosks: name, floor, category group, keywords, provenance |
| `categories.json` | authored (proposed) | Taxonomy: category IDs, subcategories, allowed attributes, aliases |
| `products.json` | authored (proposed) | 219 products with demo prices |
| `scenarios.json` | authored | Eight scenarios for demo coverage and tests |
| `graph.json` | **generated** | `GraphData` for the routing engine |
| `landmarks.json` | **generated** | Non-store landmarks and pillars with node IDs |

Schemas: `data/schemas/index.ts` (Zod) and `data/schemas/*.schema.json` (generated).

## Commands

```bash
npm run generate:graph    # layouts + floors + stores -> graph.json, landmarks.json (deterministic)
npm run generate:schemas  # Zod schemas -> data/schemas/*.schema.json
npm run validate:data     # all checks; exits 1 on any error
```

Never edit `graph.json` or `landmarks.json` by hand. After any layout, floors or stores change: `generate:graph`, then `validate:data`.

## Conventions

- Coordinates in metres, origin north-west, x east, y south, shared by all floors.
- IDs follow `mall-data.md` section 4. Node and edge IDs are generated and can change when a layout changes, so other files reference stores and landmarks, never node IDs.
- Fire stairs (`FSTAIR`) and fire exits (`EXIT`) are `FIRE` nodes with no edge or connector and `routable: false`.
- `provenance` is `layout-reference`, `created-demo` or `assumed`.
- Invalid fixtures in `data/fixtures/invalid/` are never loaded by `validate:data`; tests load them directly.

## Floor plan summary

Shared plan: corridor loop with an atrium ring, cross passages and two spurs; a bridge on FF, SF and TF. Details in `.kiro/specs/s1-mall-dataset/design.md` section 3.
