# S2 Verification Report

Sprint S2 (`s2-routing-engine`), roadmap **I-04** only. Mode: Initial.

**Result in one line: I-04 is verified on fixtures only.** The real mall dataset (I-03, sprint S1) does not exist, so the engine has not run on `data/mall/hollow-moon/graph.json`. The I-04 checkbox in `docs/roadmap.md` stays unticked and its status reads "In review: verified on fixtures only, real-data check waits for S1 (I-03)".

**Environment.** Linux sandbox. Node **v24.22.1** (nvm). `node --version` was run first and reported major 24. CPU: Intel(R) Xeon(R) Platinum 8488C.

## 1. Commands

| Command | Node | Exit | Notes |
|---|---|---|---|
| `node --version` | v24.22.1 | 0 | Major 24 |
| `npm ci` | v24.22.1 | 0 | 0 vulnerabilities |
| `npm run ci:build` | v24.22.1 | 0 | typecheck, lint, Vitest 40 files and 353 tests passed, `validate:data` (still the I-03 stub), `vite build` (JavaScript 415.81 kB, 129.39 kB gzip, unchanged from S0c) |
| `npm run test:e2e` | v24.22.1 | 0 | 122 passed, 2 skipped (the same two as S0c), `mobile` and `desktop` projects |
| `npx vitest run src/domain/routing/routing.benchmark.test.ts` | v24.22.1 | 0 | 1 test passed, numbers in section 3 |

S2 adds no dependency and no e2e test. The engine is not wired into any screen, so the e2e run shows only that nothing in the app broke.

## 2. Results per requirement group (fixtures and generated graphs)

| Group | Result | Evidence |
|---|---|---|
| Graph data and validation | Pass on fixtures | `build-graph.test.ts`: valid fixture builds; five invalid fixtures and extra cases give the expected error codes, all problems reported together |
| Shortest path and costs | Pass on fixtures | `shortest-path.test.ts`: lift wait charged once per ride, escalator not usable backwards, fire node never entered, forbidden types, penalised cost versus real time, tie rule |
| Stop order and planning | Pass on fixtures | `stop-order.test.ts` (Held-Karp against brute force up to 7 stops), `plan-route.test.ts` (manual and optimise order, duplicates, 8-stop limit, unreachable and `allowPartial`, disconnected graph, `rerouteFrom`, `insertFacilityStop`) |
| Checkpoints, instructions, display | Pass on fixtures | `checkpoints.test.ts`, `instructions.test.ts`, `format.test.ts`: 15 m spacing, turn and junction rules, connector entry and exit, templates, left and right, rounding |
| Property tests | Pass | `routing.property.test.ts` (fast-check, at least 100 runs) on the fixture and on generated grids: not worse than a random order, every step is a real edge or connector, total equals sum of legs, reroute bound, determinism, displayed time not above penalised cost |
| Performance | Pass on a generated graph only | Section 3 |
| Purity | Pass | No React, DOM, file system or network import in `src/domain`. Only the benchmark test imports `node:os` (CPU model). Tests read fixtures with `import.meta.glob` |
| Documentation | Pass | `docs/architecture/routing.md`, decision 0013, `docs/setup/getting-started.md`, `docs/kiro-setup-overview.txt`, `docs/roadmap.md` (I-04 only) |

Total on fixtures and generated graphs: 353 tests in 40 files pass (the whole project, including the S0 tests).

## 3. Benchmark (task 7.2)

`planRoute`, 8 stops, preference `escalator`, `optimise`, generated five-floor grid graph of 2,000 nodes, 30 runs after 5 warm-ups. Limit: median under 100 ms.

| Run | Median | Max |
|---|---|---|
| Standalone, this session | 3.79 ms | 5.93 ms |
| Standalone, earlier runs in the sprint | 4.14, 3.62, 3.76, 3.60 ms | 5.76, 4.62, 5.18, 4.43 ms |
| Inside the full `ci:build` run (recorded when the test was written) | 6.77 ms | 11.60 ms |

Machine: Intel(R) Xeon(R) Platinum 8488C, Node v24.22.1. A sandbox is not a phone: the limit is met on this machine for a generated graph. It says nothing yet about the real graph or a mid-range device.

## 4. Revert checks (task 7.3)

Each mutation was applied, `vitest run src/domain` was run, and the file was restored with `git checkout` (tree clean). These were run during the implementation feature of this sprint and are recorded here from that session. They were not repeated for this report.

| Code reverted | Result |
|---|---|
| Lift flag removed (wait on every lift hop) | 3 tests failed |
| 15 m spacing rule removed | 7 tests failed |
| Cross-product sign swapped | 11 tests failed |
| Fire-node check removed from `buildGraph` | 2 tests failed |
| Fire guard removed from the search | 1 test failed |
| Extra: `rerouteFrom` made to reverse the stops | The reroute property failed on both graphs, so it is not vacuous |

## 5. Deviations from the design

Listed in full in decision 0013. In short: plan errors are `{ code }` objects, `Checkpoint` has a `nodeIndex`, legs starting or ending on a connector get entry and exit checkpoints, the destination is never a landmark in its own leg, straight-on turns get no "Turn" text, `buildGraph` has extra checks, `insertFacilityStop` plans first and returns more fields, and `maxStops: 8` joined the config.

## 6. Configuration checks

| Check | Result |
|---|---|
| New dependency | None (`package.json` and `package-lock.json` unchanged by S2) |
| Edits to `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/`, `netlify.toml` | None |
| Nothing pushed | Commits are on `feature/s2-routing-engine` only |

## 7. Not yet done (waits for S1 / I-03)

I-04 is verified on fixtures only. These checks cannot run until the mall dataset exists:

- Tests on the real `data/mall/hollow-moon/graph.json` (build, connectivity, all stores reachable, fire nodes excluded).
- The 100 ms benchmark on the real graph.
- Demo journey routes (the fixed demo list planned end to end on real data, with instruction text read by a person).
- A check that the S1 generator output matches the `GraphData` shape in `design.md` section 3.

Until these pass, `docs/roadmap.md` keeps I-04 unticked. The owner decides when it is ticked.

## 8. Not verified

- Behaviour on real mall geometry, landmarks and corridor IDs. The fixtures are small and hand-made.
- Cost values (walking speed, connector times, multiplier of 3). They are proposed defaults, not measured.
- Performance on a phone.
- Any screen using the engine. None exists yet (I-10, I-11).
