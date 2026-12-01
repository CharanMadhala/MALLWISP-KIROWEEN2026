# Routing engine (S2, roadmap I-04)

Status: built and verified on fixtures, and since sprint S1 also tested on the proposed real graph `data/mall/hollow-moon/graph.json` (`src/domain/routing/real-data.test.ts`, see `docs/testing/s1-verification.md`). The roster behind that graph still awaits owner approval. Original report: `docs/testing/s2-verification.md`.

Code: `src/domain/routing/`. It is pure TypeScript with no React, DOM, file system or network imports. Spec: `.kiro/specs/s2-routing-engine/`. Choices: `docs/decisions/0013-s2-routing-engine-choices.md`.

## 1. Public functions

Exported from `src/domain/routing/index.ts`.

| Function | Purpose |
|---|---|
| `buildGraph(data)` | Validates `GraphData` and returns `{ ok: true, graph }` or `{ ok: false, errors }` listing every problem |
| `shortestPaths(graph, source, options)` | One Dijkstra run from a node to every node (or until all wanted targets are settled) |
| `planRoute(graph, request)` | Orders the stops, builds legs, checkpoints and instructions, totals |
| `rerouteFrom(graph, previousRequest, newStartNodeId, remainingStopIds)` | Plans again from a new start with the earlier preference, forbid list and order mode |
| `insertFacilityStop(graph, request, facilityType)` | Adds the cheapest instance of a facility type at the cheapest position |
| `roundDistanceM`, `minutesRoundedUp` | Display values |

Errors are returned, never thrown: `unknown_start`, `unknown_stop`, `too_many_stops`, `unreachable`, `no_feasible_order`, `no_facility`. Each is an object with a `code` field (see `PlanError` in `types.ts`).

## 2. Data shape (`GraphData`, shared with S1)

```ts
type ConnectorType = 'LIFT' | 'ESC' | 'STAIR';
type NodeKind = 'CORRIDOR' | 'ENTRANCE' | 'CONNECTOR' | 'FACILITY' | 'FIRE';
interface FloorData { id: string; name: string; order: number }
interface NodeData { id: string; floor: string; x: number; y: number; kind: NodeKind } // metres, y points south
interface EdgeData { id: string; from: string; to: string; lengthM: number; corridorId?: string } // walkable both ways
interface ConnectorData { id: string; type: ConnectorType; from: string; to: string } // one direction, adjacent floors
interface PlaceData { id: string; name: string; kind: 'store' | 'facility'; facilityType?: string;
                      floor: string; x: number; y: number; nodeId: string }
interface GraphData { floors: FloorData[]; nodes: NodeData[]; edges: EdgeData[]; connectors: ConnectorData[]; places: PlaceData[] }
```

`buildGraph` rejects: duplicate IDs, unknown floors, non-finite coordinates, edge or connector endpoints that do not exist, place `nodeId` that does not exist, `lengthM` that is not finite and greater than 0, a connector whose floors do not differ by exactly 1 in `order`, and any edge or connector touching a `FIRE` node. Connectors carry no cost in the data. Costs come from `ROUTING_CONFIG`.

The generator written in S1 must produce this shape. That check has not been done yet (see the report).

## 3. Cost table

`ROUTING_CONFIG` in `config.ts`. These are proposed defaults, approved as starting values and to be tuned later with a decision record.

| Item | Value |
|---|---|
| Walking speed | 1.2 m/s |
| Escalator | 0 s wait, 35 s per floor |
| Lift | 60 s wait, 8 s per floor |
| Stairs | 0 s wait, 25 s per floor |
| Non-preferred connector multiplier | 3 |
| Turn angle | 30 degrees |
| Junction minimum degree | 3 walking neighbours |
| Junction heading fallback | 10 degrees |
| Minimum spacing between checkpoints | 15 m |
| Landmark radius | 10 m |
| Distance rounding | 10 m |
| Maximum stops | 8 |

All costs are integer milliseconds. A walking edge costs `round(lengthM / 1.2 * 1000)`. Every step has `timeMs` (real time, shown to the shopper) and `costMs` (time with the multiplier applied to connector types other than the preferred one, lift wait included). The optimiser uses `costMs`. The displayed time uses `timeMs`, so the penalty is never shown. The preference `lift`, `escalator` or `stairs` maps to LIFT, ESC or STAIR. The request option `forbid` removes types, and a forbidden type has infinite cost.

## 4. Algorithms

**Shortest path.** Dijkstra with a binary min-heap. The state is `(node, ridingLift)`. A lift hop that starts a ride costs wait plus per-floor time. A hop that continues a lift ride costs per-floor time only, so three floors by lift cost 60 + 2 x 8 s. Walking, escalator and stairs steps reset the flag. Connectors are one-way, so an escalator cannot be used backwards. A `FIRE` node is never entered. Unreachable targets get cost `Infinity`.

**Stop order.** `planRoute` runs Dijkstra from the start and from each stop (at most 9 runs) to build a cost matrix. With `optimise`, Held-Karp dynamic programming finds the cheapest order of up to 8 stops (256 masks). With `manual`, the given order is kept. Duplicate stop IDs collapse to the first one, and zero stops give an empty route.

**Facility insertion.** For each instance of the facility type and each position in the route, the added cost is `d(a,f) + d(f,b) - d(a,b)` (at the end, `d(last,f)`). The lowest added cost wins.

**Rerouting.** Plans again from the new start and the remaining stops. From a node on the original route that is a leg start, a stop or a node reached by walking, the new route never costs more than the remaining original route. Starting mid-ride is excluded because the lift wait is paid again.

**Checkpoints and instructions.** For each leg: connector entry and exit (always), turns of at least 30 degrees, junctions (3 or more walking neighbours and a change of `corridorId`, or a heading change of at least 10 degrees when `corridorId` is missing), and the destination (always). Turns and junctions are kept only if at least 15 m of walking has passed since the previous kept checkpoint. Instructions come from fixed templates only (no generated text). The landmark is the nearest other place on the same floor within 10 m. Left or right uses the cross product `d1.x * d2.y - d1.y * d2.x` with y pointing south: positive is right.

## 5. Tie rules

- Dijkstra settles equal costs in order of node index, and node index follows sorted node ID. When two predecessors give an equal cost, the lower node index is kept.
- Held-Karp sorts stops by place ID first and picks the lowest place ID at each tie, so the result is the lexicographically smallest optimal order. The input order of stops does not change an `optimise` result.
- Facility insertion ties go to the lowest position, then the lowest place ID.
- Landmark ties go to the lowest place ID.
- Same input always gives the same output.

## 6. Limits

- At most 8 distinct stops. More gives `too_many_stops` before any search.
- Performance: a route with 8 stops on a generated five-floor graph of 2,000 nodes took a median of about 4 ms on the sandbox machine against a 100 ms limit (details in the report). It has not been timed on the real graph.
- Straight-on turns (cross product 0) give a checkpoint but no "Turn" text.
- A start inside a lift ride is not modelled: a new route from a lift node pays the wait again.
- No live data. Closed lifts or escalators are handled only through `forbid` in the request.
- Instruction wording is English only.
