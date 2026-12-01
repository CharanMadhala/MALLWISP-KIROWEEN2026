Roadmap: I-03
Mode: Initial

> **Status: structure built and verified; roster and catalogue awaiting owner approval.** This spec was written after the work was done in one session, as the Kiro evidence for sprint S1. The owner asked for everything that does not need the roster approval to be built, and for a proposed roster and catalogue to be generated from a proposal document. I-03 stays **unticked** until the owner approves the roster.

# Requirements Document: S1 Mall Dataset Foundation

## Introduction

Roadmap I-03 (sprint S1, spec folder `s1-mall-dataset`). Builds the Hollow Moon Mall dataset foundation: schemas, authored floor layouts, a deterministic graph generator, the taxonomy, a proposed store roster and catalogue, scenarios, fixtures and a real validator. Rules come from `dataset-engineering.md`, `mall-data.md` (sections 3 to 11) and `ai-and-data-integrity.md` section 3.

### Objective

Give routing (S2), the map (S3), the AI layer (S4a) and later sprints one validated, consistent dataset with stable IDs, so that every route, store, product and landmark resolves.

### User problem

Without data the routing engine, the AI schemas and the demo journey have only test fixtures. The dataset must be believable for the demo, internally consistent and cheap to change.

### Dependencies and blockers

- Blueprint `mall-data.md` is **PROPOSED**. The owner asked to build everything that does not depend on the roster approval. The roster, catalogue and taxonomy are therefore generated as **PROPOSED** and marked `awaiting-owner-approval`.
- I-02 parent is not required for this sprint (no UI).
- The routing types (`src/domain/routing/types.ts`) and the taxonomy parser (`src/server/ai/taxonomy.ts`) already exist; the dataset must match them.

### Out of scope

The map renderer (S3), landmark resolution (S6), catalogue matching (S5), any UI, any AI call, deployment. Real-mall data is never copied: the layout is inspired by a reference plan and every record is created for this fictional mall.

## Glossary

- **Layout file**: authored per-floor JSON (`layout/{floor}.json`): corridor centre-lines, voids, gardens, fire cores, store rectangles with entrances, non-store landmarks and pillar positions.
- **Generated files**: `graph.json` and `landmarks.json`, produced by `npm run generate:graph`, committed, never edited by hand.
- **Proposal**: the roster, taxonomy and catalogue in `docs/data/s1-roster-proposal.md`.

## Requirements

### Requirement 1: Schemas

1. THE sprint SHALL provide Zod schemas for every dataset file in `data/schemas/index.ts` and generated JSON schemas in `data/schemas/*.schema.json`.
2. THE graph schema SHALL have exactly the shape of `GraphData` so that `buildGraph` accepts `graph.json`.
3. THE taxonomy SHALL parse with `parseTaxonomy` from `src/server/ai/taxonomy.ts`.

### Requirement 2: Floors and layout

1. THE dataset SHALL have five floors LGF, UGF, FF, SF and TF sharing one origin, about 140 x 90 m, with the pillar grid A to H by 1 to 14.
2. EACH layout SHALL contain corridors as polylines, atrium voids (FF, SF, TF) or gardens (LGF, UGF), four fire-stair cores, store and kiosk rectangles with entrances, and landmarks.
3. LIFT shafts and the two west and two east lift clusters SHALL be at the same plan position on every floor; two escalator banks and two public staircases SHALL sit beside the atrium on every floor.
4. FSTAIR and EXIT landmarks SHALL exist on every floor and SHALL have no routable edge or connector.
5. A pillar landmark SHALL exist only where a grid point is walkable and not inside a store, void, garden, fire core or connector, and SHALL be joined to its nearest corridor node.

### Requirement 3: Graph generator

1. THE generator SHALL produce `graph.json` and `landmarks.json` from the layouts, `floors.json` and `stores.json` only.
2. EDGE lengths SHALL be computed from node coordinates, never typed.
3. THE generator SHALL be deterministic and idempotent: two runs give byte-identical files.
4. THE generator SHALL create an up and a down connector for each lift, escalator bank and staircase between adjacent floors, with IDs `CN-{type}-{nn}`.

### Requirement 4: Roster, catalogue and taxonomy (PROPOSED)

1. THE proposal SHALL contain 60 to 70 stores and kiosks and 150 to 250 products, each with a provenance of `layout-reference`, `created-demo` or `assumed`.
2. THE taxonomy SHALL include `footwear.running-shoes`, `apparel.formal-shirts` and `gifts.birthday` and categories for the blueprint groups.
3. EVERY product SHALL use a category, subcategory and attribute values from the taxonomy and a store on the same floor.
4. THE roster and catalogue SHALL be marked `awaiting-owner-approval`, and the proposal document SHALL say so.

### Requirement 5: Demo coverage

1. THE data SHALL support: running shoes under 4,000 rupees from Nike and Adidas plus at least two other brands; formal shirts from several brands and materials; birthday gifts under 2,000 rupees on at least three floors; a pillar start on LGF (B12); an ambiguous lift start; a multi-floor route; a cafe and washroom facility stop; an unsupported request; a duplicate store name; a disconnected-graph fixture.

### Requirement 6: Validator

1. `npm run validate:data` SHALL replace the stub and check: schemas; unique IDs; ID formats; references; store rectangles do not overlap each other, voids, gardens, fire cores, connectors or corridors; every entrance is on its store edge and touches a corridor; every node lies in walkable space; the graph is strongly connected for walkable nodes; connectors join matching positions on adjacent floors; fire stairs and exits have no routable edge; edge lengths match coordinates; generated files equal the generator output; product and taxonomy integrity; scenario references; demo coverage and scale targets; JSON schema files are current.
2. THE validator SHALL exit non-zero on any error and SHALL NOT load `data/fixtures/invalid`.
3. Valid fixtures SHALL pass; invalid fixtures SHALL fail with the expected codes in tests.

### Requirement 7: Verification of S2 and S4a on real data

1. THE routing engine SHALL be tested on the real `graph.json` (demo routes, preferences, facility stop, fire nodes, 8-stop benchmark under 100 ms).
2. THE AI taxonomy parser, extraction schema and scripted answers SHALL be tested against the real `categories.json` and `landmarks.json`.

### Requirement 8: Documentation and approval state

1. THE sprint SHALL record decision 0015, the data documentation and the verification report, and SHALL leave I-03 unticked with status "In review: structure built, roster and catalogue awaiting owner approval".

## Acceptance criteria

- `npm run validate:data` exits 0 on the real dataset and the checks in requirement 6 each fail in a mutation test.
- `npm run generate:graph` twice gives identical files.
- `npm run ci:build` exits 0 on Node 24.
- No file names the reference mall; real brand names are plain text only.
