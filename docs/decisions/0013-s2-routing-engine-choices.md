# 0013 - S2 routing engine choices

- **Date:** 3 December 2026
- **Status:** Accepted (owner)
- **Approved by:** the owner, with the S2 requirements, design and tasks and the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md` (questions 3, 9 and 13).

## Context and problem

Roadmap I-04 needs shortest paths across floors, exact ordering of up to 8 stops, cheapest facility insertion, checkpoints with templated instructions, rerouting and disconnected-graph handling, all in under 100 ms. The real mall graph (I-03, sprint S1) is not built, so the engine is developed and tested on fixtures and on a generated grid.

## Options considered

1. **Cost unit.** (a) Floating seconds. (b) Integer milliseconds.
2. **Preference.** (a) Forbid non-preferred connectors. (b) Multiply their cost, and keep real time separate.
3. **Lift wait.** (a) Wait on every lift hop. (b) Wait once per ride, using a flag in the search state.
4. **Connector direction.** (a) Both ways. (b) One direction per connector record.
5. **Connector costs.** (a) In the graph data. (b) In `ROUTING_CONFIG`.
6. **Junction detection.** (a) Degree only. (b) Degree plus a corridor change, with a heading fallback.
7. **Stop order.** (a) Heuristic. (b) Held-Karp, exact.

## Decision

- Integer milliseconds (1b). No rounding drift, exact equality in ties.
- Penalised cost and real time are separate (2b). The optimiser uses `costMs`. The shopper sees `timeMs`. Forbidden types have infinite cost.
- Lift wait once per ride (3b). The search state is `(node, ridingLift)`.
- Directed connectors (4b). An escalator is not usable backwards.
- Costs come from `ROUTING_CONFIG` (5b). The data carries no costs, so tuning needs no data change. The values are proposed defaults, approved as starting values.
- Junction: 3 or more walking neighbours and a change of `corridorId`; if `corridorId` is missing, a heading change of at least 10 degrees (6b). Turns need 30 degrees. Both need 15 m since the previous checkpoint.
- Exact order with Held-Karp for up to 8 stops (7b).
- Tie rules: lowest node ID in the search, lexicographically smallest optimal stop order, lowest position then lowest place ID for facility insertion, lowest place ID for landmarks.
- Fallback phrases added to the templates in `engineering-practices.md` section 4: "Walk {distance} m" and "Turn {left|right}" with no landmark, and "Arrived at {Store}" when no side applies.
- `GraphData` shape fixed in `design.md` section 3 is the contract for S1.
- Roadmap wording for I-04: not ticked, status "In review: verified on fixtures only, real-data check waits for S1 (I-03)".

## Deviations from design.md made during implementation

- Plan errors are objects with a `code` field (`error.code`), with data: `unknown_start{nodeId}`, `unknown_stop{stopId}`, `too_many_stops{count,max}`, `unreachable{stopIds,nodeIds}`, `no_feasible_order`, `no_facility{facilityType}`. The design text showed `error: 'unreachable'`.
- `Checkpoint` has an extra field `nodeIndex` (position in the leg's node sequence), used by the instruction builder.
- A leg that starts with a connector gets a `connector_entry` checkpoint at node 0. A leg that ends on a connector gets `connector_exit` and then `destination` at the same node. The design listed interior nodes only.
- The destination place is never used as a landmark in any instruction of its own leg (the design excluded it only for the announcement). This avoids "Turn left at Dune Toys" on the way to Dune Toys.
- A turn or junction with cross product 0 (straight on) gets a checkpoint but no "Turn" instruction.
- Connector hops on an `Arc` use `lengthM` 0. `ROUTING_CONFIG` gained `maxStops: 8`.
- `buildGraph` also rejects duplicate IDs, unknown floors on nodes and places, and non-finite coordinates.
- `insertFacilityStop` plans the request first (so `optimise` requests work), uses the route order, skips instances with infinite cost, and returns `facilityId`, `position` and `addedCostMs`. Its `unreachable` error lists all instances.
- Extra guard: `shortestPaths` never enters a `FIRE` node even if an arc to it existed.
- Angle comparisons use a 1e-9 tolerance, so exactly 30 degrees counts as a turn.
- The fixture `routing-disconnected` sits in `data/fixtures/invalid` but `buildGraph` accepts it, because it is a routing case and not a data error.

## Reasoning and trade-offs

- Penalty as a multiplier keeps every route possible (unless forbidden) and shows true time. Cost: the optimiser may pick a slower route than the shopper's literal request, by design.
- Held-Karp is exact and fast at 8 stops. It would not scale past about 15 stops, which the limit rules out.
- Costs outside the data keep S1 simple, but the S1 generator must match the `GraphData` shape, which is not yet checked.

## Consequences

- I-04 is verified on fixtures and a generated 2,000-node graph only. The roadmap stays unticked until the real-data checks in `docs/testing/s2-verification.md` (section "Not yet done") pass after S1.
- The 100 ms limit is measured on a generated graph, not on the real one.
- Later sprints (I-10, I-11) use `planRoute`, `rerouteFrom` and `insertFacilityStop` from `src/domain/routing`.
- Updated: `docs/roadmap.md` (I-04 only), `docs/architecture/routing.md`, `docs/setup/getting-started.md`, `docs/kiro-setup-overview.txt`.
