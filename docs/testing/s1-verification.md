# S1 Verification Report

Sprint S1 (`s1-mall-dataset`), roadmap **I-03**. Mode: Initial.

**Result in one line: the dataset structure is built and verified; the store roster, catalogue and taxonomy are PROPOSED and awaiting owner approval, so I-03 stays unticked.** The routing engine (I-04) and the AI taxonomy layer (I-06) now also pass tests on this proposed real data; they stay unticked because the data is not approved.

**Environment.** Linux sandbox, Node **v24.22.1** (nvm; `node --version` was run first and reported major 24). CPU: Intel(R) Xeon(R) Platinum 8488C.

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.1 |
| `npm run ci:build` | 0 | typecheck, lint, Vitest (57 files, 541 tests), `validate:data` (real validator), `vite build` (JavaScript 415.81 kB, 129.39 kB gzip, unchanged) |
| `npm run validate:data` | 0 | 53 stores, 13 kiosks, 219 products in 20 categories; 467 nodes, 460 edges, 64 connectors, 91 places, 315 landmarks (212 pillars); 0 warnings; 2 notes (roster and catalogue awaiting approval) |
| `npm run generate:graph` run again after the final change, then `npm run generate:schemas` | 0 | `git status` showed no change in `data/`, so the generated files are byte-identical and idempotent |

Not run: `npm ci` (node_modules already present and unchanged; no dependency was added) and `npm run test:e2e` (no UI change in this sprint).

## 2. Results per requirement

| Requirement | Result | Evidence |
|---|---|---|
| 1 Schemas | Pass | `data/schemas/index.ts`, 9 generated JSON schemas; `validate:data` fails if one is stale (mutation test); `graph.json` accepted by `buildGraph`; `categories.json` accepted by `parseTaxonomy` |
| 2 Floors and layout | Pass | Five layouts, one origin, 140 x 90 m, pillar grid; 4 lift shafts, 2 escalator banks, 2 staircases, 4 fire cores and 6 fire landmarks (4 FSTAIR, 2 EXIT) per floor; pillar B12 on LGF exists |
| 3 Generator | Pass | `generate.test.ts`: byte-identical to the committed files, deterministic, lengths from coordinates, 32 + 16 + 16 connectors, one place per store, fire nodes isolated |
| 4 Roster, catalogue, taxonomy | Built, **awaiting approval** | 66 stores and kiosks, 219 products, 20 categories, provenance on every record, `status: awaiting-owner-approval`, `docs/data/s1-roster-proposal.md` |
| 5 Demo coverage | Pass | Validator coverage checks and 8 scenarios (demo journey, pillar start, ambiguous lift start, multi-floor route, facility stop, unsupported request, duplicate store name, disconnected-graph fixture) |
| 6 Validator | Pass | `checks.test.ts` (33 validator tests plus 10 generator tests): the real data has no errors; 19 mutation tests each break one rule; valid fixtures pass; 10 invalid fixtures fail with the expected codes |
| 7 S2 and S4a on real data | Pass | Section 3 and 4 |
| 8 Documentation | Pass | Decision 0015, `docs/data/mall-dataset.md`, setup guide, overview, architecture notes, roadmap status |

## 3. Routing engine on the real graph (`src/domain/routing/real-data.test.ts`)

8 tests pass: the graph builds; 66 stores and 30 fire nodes (no arcs); every store and facility is reachable from pillar B12; the demo journey (Nike, Van Heusen, Gift Garden from B12) visits LGF, UGF, FF and SF with checkpoints and instructions; no route touches a fire node under any preference; lift, escalator and stairs preferences each give a route using only that connector type on the multi-floor scenario; a refreshments stop and a washroom stop insert; benchmark below.

| Benchmark | Median | Max |
|---|---|---|
| `planRoute`, 8 stops, preference escalator, real graph of 467 nodes, 30 runs after 5 warm-ups | 0.86 ms | 1.68 ms |

Limit: median under 100 ms. This is a sandbox CPU, not a phone.

## 4. AI layer on the real taxonomy (`src/server/ai/real-taxonomy.test.ts`)

4 tests pass: `categories.json` contains the three categories the scripted answers use; the extraction schema built from it accepts a real item and rejects an invented category and an invented attribute value; the four recorded extraction and clarification answers validate against it; the recorded ambiguous-location candidates (`LM-UGF-LIFT-01`, `LM-UGF-LIFT-02`) exist in `landmarks.json` and satisfy the location schema. No model was called.

## 5. Known limits and not done

- The roster, catalogue and taxonomy are a proposal. The owner may rename, move, add or remove records; after approval the `status` fields change to `approved`, and the owner ticks I-03.
- Node and edge IDs are generated and change with the layout, so nothing else stores them.
- The extraction handler is not yet wired to load `categories.json` (planned for S4).
- The map (S3) and the screens do not use the data yet; the layout is checked by geometry rules, not by eye. Nothing has been drawn.
- Store and product names for real brands are plain text; model names are generic demo names.
- Revert checks: the 19 validator mutation tests break one rule each on a copy of the real data and all fail as expected. Separate revert checks of the generator code were not run.
