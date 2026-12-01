Roadmap: I-04
Mode: Initial

> **Status: Approved by the owner** (requirements, design and tasks, together with the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md`, questions 3, 9 and 13). Finalised on branch `feature/s2-routing-engine`. The owner also approved fixture-first work: I-04 is built and verified on small test fixtures, and the real-data checks wait for S1 (I-03) and are listed as **not yet done**.

# Requirements Document: S2 Multi-floor Routing Engine

## Introduction

Roadmap I-04 (sprint S2, spec folder `s2-routing-engine`). Builds the deterministic routing engine in `src/domain/` as pure TypeScript: shortest paths with connector costs and preference multipliers, exact stop ordering for up to 8 stops, cheapest facility insertion, checkpoint extraction, templated instructions, rerouting and disconnected-graph handling. Rules come from `engineering-practices.md` section 4, `mall-data.md` sections 6 and 6A, and `ai-and-data-integrity.md` section 7. Multi-agent workflow is allowed for this sprint (`development-workflow.md` section 6) and an Opus review of the algorithm design is planned.

### Objective

Given a validated navigation graph, a start node, a list of destination store entrances and a transition preference, return an ordered, valid, multi-floor route with checkpoints and instruction text, fast and without any AI.

### User problem

Shoppers need the shortest sensible route across five floors, with clear steps and correct floor changes. The route must be the same every time for the same input, and recalculated when the shopper says they are somewhere else.

### Dependencies and blockers

- I-03 (S1) provides the real graph and landmarks and is **not built**. **Approved approach:** build and verify the engine against small hand-made valid and invalid fixtures in `data/fixtures/`, using the graph types that S1 will also use, then run the same tests on the real graph once S1 is verified. Until then the roadmap entry for I-04 is **not ticked** and its status says "verified on fixtures only". Real-data checks not yet done: tests on `data/mall/hollow-moon/graph.json`, the 100 ms benchmark on the real graph, the demo-journey routes, and confirmation that the S1 generator output matches the graph types.
- I-02 (parent) is not required: `src/domain` has no React, DOM or Netlify imports (`engineering-standards.md` section 2).
- `fast-check` (approved in S0b design E1) is used for property tests.
- Node 24 is required for verification.

### Fixed design decisions (see `design.md`)

- Costs are integer milliseconds internally, so sums are exact. Optimisation uses the **penalised cost** (with the preference multiplier). The time shown to the shopper uses the **real time** (no multiplier).
- Connectors are directed records. Escalators are listed as up and down pairs. A lift wait of 60 s is charged once per ride, not per floor.
- Fixture format is a plain JSON `GraphData` (floors, nodes, edges, connectors, places). Connector costs come from the config object, never from the data.

### Out of scope

The map, any UI, landmark resolution (I-09), catalogue matching (I-08), AI, persistence, the route summary screen (I-10) and the navigation screen (I-11). Fire stairs and fire exits are never routable. No new runtime dependency.

## Glossary

- **Graph**: nodes with floor and coordinates in metres, edges with length, and floor connectors (type `LIFT`, `ESC`, `STAIR`) as defined in `mall-data.md` sections 4 and 6A.
- **Preference**: the transition preference `lift`, `escalator` or `stairs`. Non-preferred connector types cost three times their normal cost.
- **Stop**: one destination entrance node. Several items at one store are one stop.
- **Route**: ordered stops, the node path for each leg, connectors used, total cost in seconds, displayed distance and time.
- **Checkpoint**: a point where the shopper confirms arrival (rules in `engineering-practices.md` section 4).

## Requirements

### Requirement 1: Graph model and loading

**User Story:** As a developer, I want a typed, validated in-memory graph, so that every algorithm works on trusted data.

1. THE module SHALL define graph types in `src/domain/types` and a pure `buildGraph(data)` that rejects dangling edge references, non-positive weights, connectors that do not join adjacent floors, and any routable edge touching a fire stair or fire exit.
2. THE module SHALL use IDs exactly as in `mall-data.md` section 4.
3. THE module SHALL contain no React, DOM, Netlify or file-system import.

### Requirement 2: Shortest path

1. THE engine SHALL compute shortest paths by Dijkstra (A* only if the measured time needs it), with edge cost `length_m / 1.2` seconds and the connector costs of `mall-data.md` section 6A (ESC 35 s, LIFT 60 s plus 8 s per floor, STAIR 25 s, all marked proposed and tunable in one config object).
2. THE engine SHALL apply the preference multiplier of 3 to non-preferred connector types and SHALL be able to forbid a type.
3. THE engine SHALL return a typed failure `unreachable` with the unreachable node IDs when no path exists, and SHALL NOT throw for it.
4. THE engine SHALL be deterministic: equal-cost paths are broken by a fixed rule (lowest node ID order), documented in the design.
5. THE engine SHALL treat escalator edges as directional pairs.

### Requirement 3: Stop ordering

1. WHEN there are 1 to 8 stops, THE engine SHALL find the order with the lowest total cost from the start by exact search (Held-Karp or pruned permutation search), using precomputed pairwise shortest paths.
2. WHEN the user supplied a manual order, THE engine SHALL keep it and only compute the legs.
3. WHEN there are more than 8 stops, THE engine SHALL return a typed error `too_many_stops`.
4. IF a stop is unreachable, THEN THE engine SHALL name it in a typed result and SHALL still return the route for the reachable stops when the caller asks for a partial route.

### Requirement 4: Facility insertion

1. THE engine SHALL insert one facility stop (for example a washroom or cafe) by cheapest insertion across all positions and all instances of that facility type, and SHALL return the added cost.

### Requirement 5: Checkpoints and instructions

1. THE engine SHALL create checkpoints at heading changes of 30 degrees or more, junctions of degree 3 or more where the corridor changes, each connector entry and exit with a floor-change confirmation, and each destination entrance.
2. THE engine SHALL merge edges with no checkpoint into one instruction and SHALL NOT place checkpoints closer than 15 m, except at connectors and destinations.
3. THE engine SHALL produce instruction text from fixed templates only (`Walk {distance} m towards {landmark}`, `Turn {left|right} at {landmark}`, `Take {connector} {up|down} to {floor}`, `{Store} is on your {left|right}`), with left or right from the sign of the 2D cross product (y points south), and `{landmark}` the nearest named store or facility within the stated radius.
4. THE engine SHALL distinguish an instruction (walking) from a checkpoint arrival in its output types.
5. THE engine SHALL round displayed distance to the nearest 10 m and time up to whole minutes.

### Requirement 6: Rerouting

1. WHEN given a new confirmed start node and the remaining stops, THE engine SHALL recompute the remaining route, keeping a manual order if one was set.
2. THE engine SHALL reject a start node that is not in the graph with a typed error.

### Requirement 7: Performance

1. THE route calculation with 8 stops SHALL take under 100 ms. A Vitest benchmark test SHALL measure it on a generated five-floor benchmark graph (about 2,000 nodes, larger than the planned real graph) now, and on the real graph after S1. The report SHALL state the measured median, the number of runs and the machine, and SHALL say the real-graph measurement is not yet done.

### Requirement 8: Tests

1. Unit tests SHALL cover: shortest path with each preference; connector cost arithmetic; fire stairs never used under any preference; stop ordering against a brute-force reference for up to 7 stops; manual order; facility insertion; checkpoint rules including the 15 m rule; left and right templates; rerouting; disconnected graph.
2. Property tests (`fast-check`, at least 100 runs) SHALL assert: the optimiser never returns a cost above any random permutation; the route path only uses existing edges; the total cost equals the sum of leg costs; rerouting from a node on the route does not cost more than the remaining part of the original route.
3. THE tests SHALL load fixtures from `data/fixtures/valid/` and `data/fixtures/invalid/` (the disconnected sample). No live AI, no network.

### Requirement 9: Documentation and roadmap

1. THE sprint SHALL document the algorithms and connector costs in `docs/architecture/routing.md`, add decision record `docs/decisions/0013-s2-routing-engine-choices.md`, write `docs/testing/s2-verification.md`, and update `docs/roadmap.md` (I-04 only) after verification.
2. THE roadmap SHALL NOT tick I-04 and SHALL NOT set it to Verified while the real-graph checks are not done. It SHALL state "verified on fixtures only, real-data check waits for S1 (I-03)" using the status rules in `project-planning.md`. The verification report SHALL repeat this and list the real-data checks as not yet done.

## Edge cases

Start equals a destination; two destinations at one node; destination on the start floor only; stop reached only by a connector type the preference forbids; zero stops; duplicate stops; floor connector present on one floor but missing on the next; graph with a single node.

## Open items for the owner

None blocking. Carried to S1: the generator must emit graph data in the `GraphData` shape in `design.md` and must not rely on per-connector costs in the data (the engine reads costs from its config).
