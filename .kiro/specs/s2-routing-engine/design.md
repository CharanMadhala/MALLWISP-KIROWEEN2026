# Design Document: S2 Multi-floor Routing Engine

Roadmap: I-04. Mode: Initial. Requirements: `requirements.md`. Approved by the owner with the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md`.

## 1. Overview

A pure TypeScript module in `src/domain/routing/`. No React, DOM, Netlify, file-system, network or AI import. All functions are deterministic and return typed results. Errors are values (`{ ok: false, error }`), never thrown for expected cases.

## 2. Files

| File | Responsibility |
|---|---|
| `src/domain/routing/types.ts` | `GraphData`, `Graph`, `Preference`, request, route, checkpoint, instruction and error types |
| `src/domain/routing/config.ts` | `ROUTING_CONFIG` (one object, all proposed values) |
| `src/domain/routing/build-graph.ts` | `buildGraph(data)`: validate and index |
| `src/domain/routing/shortest-path.ts` | binary heap and state-based Dijkstra |
| `src/domain/routing/stop-order.ts` | Held-Karp exact ordering |
| `src/domain/routing/plan-route.ts` | `planRoute`, `rerouteFrom`, `insertFacilityStop` |
| `src/domain/routing/checkpoints.ts` | checkpoint extraction for one leg |
| `src/domain/routing/instructions.ts` | templates, left or right, landmark lookup |
| `src/domain/routing/format.ts` | display rounding |
| `src/domain/routing/index.ts` | public exports |
| `src/domain/routing/test-support/` | fixture loader (`import.meta.glob`) and the generated benchmark graph builder |
| `data/fixtures/valid/routing-mini.graph.json` | hand-made three-floor graph (LGF, UGF, FF) |
| `data/fixtures/invalid/routing-*.graph.json` | disconnected sample, dangling edge, zero length, connector skipping a floor, edge touching a fire node |

Tests sit next to each file as `*.test.ts`. Vitest already includes `src/**/*.test.{ts,tsx}`. Fixtures are read in tests only, with `import.meta.glob(..., { eager: true, import: 'default' })`, so no file-system module enters `src/domain`. `tsconfig.app.json` may gain `resolveJsonModule` only if needed; otherwise leave it.

## 3. Data model (`GraphData`, shared with S1)

```ts
type ConnectorType = 'LIFT' | 'ESC' | 'STAIR';
type NodeKind = 'CORRIDOR' | 'ENTRANCE' | 'CONNECTOR' | 'FACILITY' | 'FIRE';
interface FloorData { id: string; name: string; order: number }           // LGF 0, UGF 1, FF 2, SF 3, TF 4
interface NodeData { id: string; floor: string; x: number; y: number; kind: NodeKind } // metres, y south
interface EdgeData { id: string; from: string; to: string; lengthM: number; corridorId?: string } // walking, both ways
interface ConnectorData { id: string; type: ConnectorType; from: string; to: string }  // directed, adjacent floors
interface PlaceData { id: string; name: string; kind: 'store' | 'facility'; facilityType?: string;
                      floor: string; x: number; y: number; nodeId: string }
interface GraphData { floors: FloorData[]; nodes: NodeData[]; edges: EdgeData[]; connectors: ConnectorData[]; places: PlaceData[] }
```

IDs follow `mall-data.md` section 4. A node with `kind: 'FIRE'` is a fire stair or fire exit and must have no edge or connector. Connectors carry no cost in the data; costs come from `ROUTING_CONFIG`.

`buildGraph(data)` returns `{ ok: true, graph } | { ok: false, errors: GraphError[] }` and reports all problems. Checks: unique IDs; edge and connector endpoints and place `nodeId` exist; `lengthM` finite and greater than 0; connector type is LIFT, ESC or STAIR; connector floors differ by exactly 1 in `order`; no edge or connector touches a `FIRE` node; floors referenced exist. `graph` holds nodes sorted by ID (index = rank), adjacency lists sorted by neighbour ID then edge ID, and a place index by ID and by facility type.

## 4. Cost model

`ROUTING_CONFIG`:

```ts
{ walkingSpeedMps: 1.2,
  connectors: { ESC: { waitS: 0, perFloorS: 35 }, LIFT: { waitS: 60, perFloorS: 8 }, STAIR: { waitS: 0, perFloorS: 25 } },
  nonPreferredMultiplier: 3,
  checkpoint: { turnAngleDeg: 30, junctionMinDegree: 3, junctionAngleDeg: 10, minSpacingM: 15, landmarkRadiusM: 10 },
  display: { distanceRoundM: 10 } }
```

All values are proposed defaults, approved by the owner as starting values, tuned later with a decision record.

All costs are integer milliseconds. Walking edge: `round(lengthM / walkingSpeedMps * 1000)`. Connector hop (one floor change): `perFloorS * 1000`, plus `waitS * 1000` when a lift hop starts a ride (see 5). Each step has two numbers: `timeMs` (real) and `costMs` (time with the preference multiplier applied to a non-preferred connector type, wait included). A forbidden type has infinite cost and is never relaxed. Optimisation always uses `costMs`. Displayed time uses `timeMs`.

Preference maps `lift`, `escalator`, `stairs` to LIFT, ESC, STAIR. Request option `forbid?: ConnectorType[]` removes types.

## 5. Shortest path (Dijkstra with a lift-ride flag)

The search state is `(nodeIndex, ridingLift)`. `ridingLift` is true only right after a LIFT connector step. A LIFT step from a state with `ridingLift = false` costs `waitS + perFloorS`; from `ridingLift = true` it costs `perFloorS` only. Any walking, ESC or STAIR step sets it false. A lift between three floors therefore costs 60 + 2 x 8 s, not 2 x 68 s. Reported node paths drop the flag.

A binary min-heap orders states by `(costMs, nodeIndex, ridingLift)`. Because node indexes follow sorted node IDs, equal-cost ties settle the lowest node ID first. When a relaxation gives an equal cost to a state that is not yet settled, the predecessor with the lower node index is kept. This is the documented tie rule (Requirement 2.4).

One run from a source computes costs to every node, stopping early when all wanted targets are settled. The result gives `costMs` per target (the cheaper of the two flag states) and path reconstruction from predecessor arrays into `PathStep[]` (`from`, `to`, `type: 'WALK' | ConnectorType`, `edgeId` or `connectorId`, `lengthM`, `timeMs`, `costMs`). A* is not used unless the benchmark fails.

Unreachable targets have cost `Infinity` and are reported, never thrown.

## 6. Planning

`planRoute(graph, request)` where `request = { startNodeId, stopIds, preference, forbid?, order: 'optimise' | 'manual', allowPartial? }`. Stops are place IDs. The result is `{ ok: true, route } | { ok: false, error }`.

1. Unknown `startNodeId` gives `unknown_start`. An unknown place ID gives `unknown_stop` (with the ID). More than 8 distinct stops gives `too_many_stops` (checked before any search). Duplicate IDs are collapsed to the first occurrence. Zero stops gives an empty route with cost 0.
2. Stops whose node is not reachable from the start are unreachable. Without `allowPartial`, the result is `{ error: 'unreachable', stopIds, nodeIds }`. With `allowPartial`, they go to `route.skippedStops` and the rest is planned.
3. Run Dijkstra from the start and from each remaining stop (at most 9 runs) and build the pairwise cost matrix. A stop on the same node as another has cost 0 between them.
4. `optimise`: Held-Karp over the remaining stops (n at most 8, 256 masks). Stops are first sorted by place ID. The recurrence is backward, `g[mask][last]` = cheapest cost to visit the stops outside `mask` starting at `last`, so reconstruction picks the lowest place ID at each tie and returns the lexicographically smallest optimal order. If every order has infinite cost (possible only with one-way connectors), the error is `no_feasible_order`.
   `manual`: keep the given order. With `allowPartial`, a stop unreachable from the previous reached point is skipped. Without it, the error is `unreachable`.
5. Build `legs`: for each consecutive pair, `{ stopId, fromNodeId, toNodeId, steps, costMs, timeMs, distanceM, checkpoints, instructions }`.
6. Totals: `totalCostMs` equals the sum of leg `costMs`. `totalTimeMs`, `totalDistanceM` (walking only) likewise. Display values (section 9) are computed from them.

`rerouteFrom(graph, previousRequest, newStartNodeId, remainingStopIds)` calls `planRoute` with the new start and the remaining stops, and the previous `order`, `preference`, `forbid` and `allowPartial`. In `manual` mode the caller passes the remaining stops in the user's order. Unknown start gives `unknown_start`.

`insertFacilityStop(graph, request, facilityType)` takes the ordered waypoint list (start, then the planned stops in the route order, passed as a `manual` request), runs Dijkstra from the start, each stop and each facility instance of that type, and for every instance and every position (between waypoint i and i + 1, and after the last) computes the added cost `d(a,f) + d(f,b) - d(a,b)`, or `d(last,f)` at the end. The minimum wins. Ties: lowest position, then lowest place ID. The result is a new route (manual order with the facility inserted) and `addedCostMs`. Errors: `no_facility` (none of that type), `unreachable`.

## 7. Checkpoints (per leg)

Input is the leg's `PathStep[]`. Walking steps are grouped; a **ride** is a maximal run of connector steps of one type. For each interior node of the leg, in order:

- **Connector entry** (first node of a ride) and **connector exit** (last node): always kept. The exit carries the new floor ID and a floor-change confirmation flag. Distance since the previous checkpoint resets at an exit.
- **Turn**: the angle between the incoming and the outgoing walking direction is at least `turnAngleDeg` (30). Kept only if the walking distance since the previous kept checkpoint, or the leg start, is at least `minSpacingM` (15).
- **Junction**: the node has at least 3 walking neighbours and the route changes corridor, meaning the incoming and outgoing edges have different `corridorId`; when either edge has no `corridorId`, a heading change of at least `junctionAngleDeg` (10) counts as a corridor change. Same 15 m spacing rule. A node that already qualifies as a turn is a turn.
- **Destination**: the last node of the leg, always kept.

Heading is undefined right after a ride, so the first walking step after a ride never makes a turn. The 15 m rule uses the walking distance accumulated from the previous kept checkpoint.

Output types: `Checkpoint { index, nodeId, floorId, kind: 'turn' | 'junction' | 'connector_entry' | 'connector_exit' | 'destination', distanceFromPreviousM, confirmFloorChange?: boolean }`. `Instruction { index, kind: 'walk' | 'turn' | 'connector' | 'arrival', text, distanceM?, endsAtCheckpoint: number }`. They are separate arrays, so a walking instruction is never confused with an arrival checkpoint (Requirement 5.4).

## 8. Instruction templates

All text comes from fixed templates in `instructions.ts`.

| Situation | Template |
|---|---|
| Walk segment of at least 5 m before a checkpoint | `Walk {distance} m towards {landmark}`; with no landmark: `Walk {distance} m` |
| Turn checkpoint or junction | `Turn {left\|right} at {landmark}`; with no landmark: `Turn {left\|right}` |
| Connector entry | `Take {the lift\|the escalator\|the stairs} {up\|down} to {floor name}` (floor is the ride's exit floor; up or down from floor `order`) |
| Destination | `{Store} is on your {left\|right}` |
| Destination with no incoming walk direction, or ahead (cross product 0) | `Arrived at {Store}` |

`{distance}` is the segment's walking distance rounded to the nearest 10 m (a segment of 5 m or more but under 15 m shows 10). `{landmark}` is the nearest place (store or facility, not the destination being announced) on the same floor within `landmarkRadiusM` (10 m) of the checkpoint node's coordinates, ties by lowest place ID. Left or right uses the 2D cross product `d1.x * d2.y - d1.y * d2.x` with `y` pointing south: positive is **right**, negative is **left**. Check: heading east (1,0) then south (0,1) gives +1, and south is on the right when facing east. For a destination, `d1` is the incoming direction and `d2` the vector from the entrance node to the place's `x`, `y`. The fallback phrases are an addition to the templates in `engineering-practices.md` section 4 and are recorded in decision 0013.

## 9. Display values

`displayedDistanceM = round(totalDistanceM / 10) * 10`. `displayedMinutes = ceil(totalTimeMs / 60000)` (0 for an empty route). The preference penalty is never part of the displayed time. The route also lists the connectors used (type, from floor, to floor) for the summary screen.

## 10. Rerouting properties

Rerouting from a node on the original route costs no more than the remaining original route when the node is a leg start, a stop, or a node reached by walking. Mid-ride nodes are excluded from the property because a new start there pays the lift wait again.

## 11. Performance

The benchmark builds a five-floor grid graph of about 2,000 nodes with lift, escalator and stair connectors and runs `planRoute` with 8 stops, preference `escalator`, `optimise`, 30 times after 5 warm-ups. The test asserts the median is below 100 ms and prints median, maximum, run count, Node version and CPU model. The report records them. Expected work: 9 Dijkstra runs over about 4,000 states plus a 256 x 8 table, a few milliseconds.

## 12. Test plan

Unit tests per file as in Requirement 8, with the brute-force reference (all permutations, up to 7 stops) comparing cost. Property tests (`fast-check`, `numRuns >= 100`) on the fixture graph and on small generated grid graphs: optimiser never worse than a random permutation; every step is an existing edge or connector; total cost equals sum of leg costs; reroute bound (section 10); determinism (same input, same output, and stop input order does not change an `optimise` result); displayed time never exceeds the penalised cost.

Regression targets the coder must include: lift ride over two floors costs one wait; escalators not usable backwards; fire node never on any path; preference `stairs` picks stairs when cost is within the multiplier and a cheaper non-preferred connector only when clearly better.

## 13. Decisions to record (0013)

Integer milliseconds; penalised cost versus real time; lift-ride flag; directed connectors; costs from the config, not the data; fallback phrases; junction rule using `corridorId` with a 10 degree fallback; tie rules; `GraphData` shape for S1; the I-04 roadmap wording (fixtures only).
