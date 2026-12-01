import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { orderStops } from './stop-order';
import { planRoute, rerouteFrom } from './plan-route';
import { bruteForce } from './test-support/cost-matrix';
import { miniGraph } from './test-support/fixtures';
import { buildGridData } from './test-support/grid-graph';
import type { Graph, GraphData, Preference, Route, RouteRequest } from './types';

const NUM_RUNS = 120;

function build(data: GraphData): Graph {
  const result = buildGraph(data);
  if (!result.ok) throw new Error('graph must build');
  return result.graph;
}

/** Raw numbers that `resolve` maps onto a graph, so one arbitrary serves any graph. */
const rawScenario: fc.Arbitrary<RawScenario> = fc.record({
  startPick: fc.nat(),
  stopPicks: fc.array(fc.nat(), { maxLength: 6 }),
  shuffleKeys: fc.array(fc.nat(), { minLength: 6, maxLength: 6 }),
  preference: fc.constantFrom<Preference>('lift', 'escalator', 'stairs'),
});
interface RawScenario {
  startPick: number;
  stopPicks: number[];
  shuffleKeys: number[];
  preference: Preference;
}

interface Scenario {
  start: string;
  stops: string[];
  shuffled: string[];
  preference: Preference;
}

function resolve(graph: Graph, raw: RawScenario): Scenario {
  const starts = graph.nodes.filter((n) => n.kind !== 'FIRE');
  const start = starts[raw.startPick % starts.length]?.id ?? '';
  const stops = [...new Set(raw.stopPicks.map((p) => graph.placeList[p % graph.placeList.length]?.id ?? ''))];
  const shuffled = stops
    .map((id, i) => ({ id, key: raw.shuffleKeys[i] ?? 0 }))
    .sort((a, b) => a.key - b.key || (a.id < b.id ? -1 : 1))
    .map((e) => e.id);
  return { start, stops, shuffled, preference: raw.preference };
}

function plan(graph: Graph, req: RouteRequest): Route {
  const result = planRoute(graph, req);
  if (!result.ok) throw new Error(`expected a route, got ${result.error.code}`);
  return result.route;
}

const gridParams = fc.record({
  seed: fc.integer({ min: 1, max: 10_000 }),
  floors: fc.integer({ min: 2, max: 3 }),
  cols: fc.integer({ min: 3, max: 5 }),
  rows: fc.integer({ min: 3, max: 4 }),
});

type Check = (graph: Graph, scenario: Scenario, raw: RawScenario) => void;

/** Runs a check on the fixture graph and on generated grid graphs. */
function onBothGraphs(name: string, check: Check): void {
  describe(name, () => {
    it('holds on the fixture graph', () => {
      const graph = miniGraph();
      fc.assert(
        fc.property(rawScenario, (raw) => {
          check(graph, resolve(graph, raw), raw);
        }),
        { numRuns: NUM_RUNS },
      );
    });

    it('holds on generated grid graphs', () => {
      fc.assert(
        fc.property(gridParams, rawScenario, (params, raw) => {
          const graph = build(buildGridData({ ...params, storesPerFloor: 3 }));
          check(graph, resolve(graph, raw), raw);
        }),
        { numRuns: NUM_RUNS },
      );
    });
  });
}

onBothGraphs('optimiser is never worse than a random permutation', (graph, s) => {
  const base = { startNodeId: s.start, preference: s.preference } as const;
  const best = plan(graph, { ...base, stopIds: s.stops, order: 'optimise' });
  const random = plan(graph, { ...base, stopIds: s.shuffled, order: 'manual' });
  expect(best.totalCostMs).toBeLessThanOrEqual(random.totalCostMs);
});

onBothGraphs('every step is an existing edge or directed connector', (graph, s) => {
  const route = plan(graph, { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'optimise' });
  const connectors = new Map(connectorTable(graph));
  for (const leg of route.legs) {
    for (const step of leg.steps) {
      if (step.type === 'WALK') {
        const edge = graph.edges.get(step.id);
        expect(edge).toBeDefined();
        const ends = [edge?.from, edge?.to];
        expect(ends).toContain(step.from);
        expect(ends).toContain(step.to);
        expect(step.lengthM).toBe(edge?.lengthM);
      } else {
        expect(connectors.get(step.id)).toEqual({ type: step.type, from: step.from, to: step.to });
      }
    }
  }
});

function connectorTable(graph: Graph): [string, { type: string; from: string; to: string }][] {
  const table: [string, { type: string; from: string; to: string }][] = [];
  graph.nodes.forEach((node, i) => {
    for (const arc of graph.arcs[i] ?? []) {
      if (arc.kind !== 'WALK') table.push([arc.id, { type: arc.kind, from: node.id, to: graph.nodes[arc.to]?.id ?? '' }]);
    }
  });
  return table;
}

onBothGraphs('total cost equals the sum of leg costs, and legs join up', (graph, s) => {
  const route = plan(graph, { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'optimise' });
  expect(route.totalCostMs).toBe(route.legs.reduce((n, l) => n + l.costMs, 0));
  expect(route.totalTimeMs).toBe(route.legs.reduce((n, l) => n + l.timeMs, 0));
  for (const leg of route.legs) expect(leg.costMs).toBe(leg.steps.reduce((n, st) => n + st.costMs, 0));
  let at = s.start;
  for (const leg of route.legs) {
    expect(leg.fromNodeId).toBe(at);
    at = leg.toNodeId;
  }
});

onBothGraphs('rerouting from a node on the route costs no more than the rest of it', (graph, s, raw) => {
  const original = plan(graph, { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'manual' });
  if (original.legs.length === 0) return;
  const legIndex = raw.startPick % original.legs.length;
  const leg = original.legs[legIndex];
  if (leg === undefined) return;
  const nodes = [leg.fromNodeId, ...leg.steps.map((st) => st.to)];
  const position = raw.shuffleKeys[0] === undefined ? 0 : raw.shuffleKeys[0] % nodes.length;
  // A node reached by walking, or a leg start. Mid-ride nodes pay the lift wait again.
  if (position > 0 && leg.steps[position - 1]?.type !== 'WALK') return;

  const restOfLeg = leg.steps.slice(position).reduce((n, st) => n + st.costMs, 0);
  const restLegs = original.legs.slice(legIndex + 1).reduce((n, l) => n + l.costMs, 0);
  const remainingStops = original.legs.slice(legIndex).map((l) => l.stopId);
  const previous: RouteRequest = { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'manual' };
  const again = rerouteFrom(graph, previous, nodes[position] ?? s.start, remainingStops);
  if (!again.ok) throw new Error(`reroute failed: ${again.error.code}`);
  expect(again.route.totalCostMs).toBeLessThanOrEqual(restOfLeg + restLegs);
  const optimised = rerouteFrom(graph, { ...previous, order: 'optimise' }, nodes[position] ?? s.start, remainingStops);
  if (!optimised.ok) throw new Error(`reroute failed: ${optimised.error.code}`);
  expect(optimised.route.totalCostMs).toBeLessThanOrEqual(restOfLeg + restLegs);
});

onBothGraphs('results are deterministic and independent of stop input order', (graph, s) => {
  const req: RouteRequest = { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'optimise' };
  const first = plan(graph, req);
  expect(plan(graph, req)).toEqual(first);
  expect(plan(graph, { ...req, stopIds: s.shuffled })).toEqual(first);
});

onBothGraphs('displayed time never exceeds the penalised cost, and fire nodes are never used', (graph, s) => {
  const route = plan(graph, { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'optimise' });
  expect(route.totalTimeMs).toBeLessThanOrEqual(route.totalCostMs);
  const fire = new Set(graph.nodes.filter((n) => n.kind === 'FIRE').map((n) => n.id));
  for (const leg of route.legs) {
    for (const step of leg.steps) {
      expect(step.timeMs).toBeLessThanOrEqual(step.costMs);
      expect(fire.has(step.from) || fire.has(step.to)).toBe(false);
    }
  }
});

onBothGraphs('checkpoints are ordered and end at the destination', (graph, s) => {
  const route = plan(graph, { startNodeId: s.start, stopIds: s.stops, preference: s.preference, order: 'optimise' });
  for (const leg of route.legs) {
    expect(leg.checkpoints.at(-1)?.kind).toBe('destination');
    expect(leg.checkpoints.at(-1)?.nodeId).toBe(leg.toNodeId);
    leg.checkpoints.forEach((c, i) => {
      expect(c.index).toBe(i);
      if (i > 0) expect(c.nodeIndex).toBeGreaterThanOrEqual(leg.checkpoints[i - 1]?.nodeIndex ?? 0);
    });
    expect(leg.instructions.at(-1)?.kind).toBe('arrival');
  }
});

describe('Held-Karp against brute force on random matrices', () => {
  it('finds the same cost and the same lexicographically smallest order', () => {
    const cost = fc.oneof({ weight: 6, arbitrary: fc.integer({ min: 0, max: 40 }) }, { weight: 1, arbitrary: fc.constant(Infinity) });
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 6 }).chain((n) =>
          fc.record({
            startCosts: fc.array(cost, { minLength: n, maxLength: n }),
            costs: fc.array(fc.array(cost, { minLength: n, maxLength: n }), { minLength: n, maxLength: n }),
          }),
        ),
        (matrix) => {
          const result = orderStops(matrix.startCosts, matrix.costs);
          const reference = bruteForce(matrix);
          if (reference.costMs === Infinity) expect(result).toBeNull();
          else expect(result).toEqual({ order: reference.order, costMs: reference.costMs });
        },
      ),
      { numRuns: 300 },
    );
  });
});
