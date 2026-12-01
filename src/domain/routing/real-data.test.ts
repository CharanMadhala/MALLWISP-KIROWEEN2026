// Real-data checks for the routing engine (roadmap I-04) on the generated Hollow Moon Mall graph.
// The graph is read at build time with import.meta.glob, so src/domain needs no file-system module.
import { cpus } from 'node:os';

import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { insertFacilityStop, planRoute } from './plan-route';
import type { Graph, GraphData, Preference, Route, RouteRequest } from './types';

const graphFiles = import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' });
const landmarkFiles = import.meta.glob<{ landmarks: { id: string; nodeId: string; floor: string }[] }>(
  '/data/mall/hollow-moon/landmarks.json',
  { eager: true, import: 'default' },
);
const scenarioFiles = import.meta.glob<{ scenarios: { id: string; startLandmarkId?: string; stopIds?: string[] }[] }>(
  '/data/mall/hollow-moon/scenarios.json',
  { eager: true, import: 'default' },
);

const data = Object.values(graphFiles)[0];
const landmarks = Object.values(landmarkFiles)[0]?.landmarks ?? [];
const scenarios = Object.values(scenarioFiles)[0]?.scenarios ?? [];

function load(): Graph {
  if (data === undefined) throw new Error('graph.json missing');
  const built = buildGraph(structuredClone(data));
  if (!built.ok) throw new Error(`graph.json rejected: ${built.errors.map((e) => `${e.code} ${e.id}`).join(', ')}`);
  return built.graph;
}

const graph = load();
const startNode = (landmarkId: string): string => {
  const node = landmarks.find((l) => l.id === landmarkId)?.nodeId;
  if (node === undefined) throw new Error(`Unknown landmark ${landmarkId}`);
  return node;
};
const scenario = (id: string): { startLandmarkId: string; stopIds: string[] } => {
  const s = scenarios.find((x) => x.id === id);
  if (s?.startLandmarkId === undefined || s.stopIds === undefined) throw new Error(`Scenario ${id} incomplete`);
  return { startLandmarkId: s.startLandmarkId, stopIds: s.stopIds };
};
const floorOf = (nodeId: string): string => graph.nodes[graph.nodeIndex.get(nodeId) ?? -1]?.floor ?? '?';

function routeNodes(route: Route): string[] {
  return route.legs.flatMap((leg) => leg.steps.flatMap((s) => [s.from, s.to]));
}

describe('graph.json (real data)', () => {
  it('is accepted by buildGraph and has the expected size', () => {
    expect(graph.floors.size).toBe(5);
    expect(graph.nodes.length).toBeGreaterThan(300);
    expect(graph.placeList.filter((p) => p.kind === 'store')).toHaveLength(66);
  });

  it('leaves fire stairs and fire exits with no arcs', () => {
    const fire = graph.nodes.filter((n) => n.kind === 'FIRE');
    expect(fire.length).toBe(30);
    for (const n of fire) expect(graph.arcs[graph.nodeIndex.get(n.id) ?? -1]).toEqual([]);
  });

  it('reaches every store and facility from pillar B12 on LGF', () => {
    const start = startNode('LM-LGF-P-B12');
    for (const place of graph.placeList) {
      const result = planRoute(graph, { startNodeId: start, stopIds: [place.id], preference: 'escalator', order: 'manual' });
      expect(result.ok, place.id).toBe(true);
    }
  });
});

describe('demo routes on the real graph', () => {
  const demo = scenario('SC-DEMO-01');
  const request = (preference: Preference): RouteRequest => ({
    startNodeId: startNode(demo.startLandmarkId),
    stopIds: demo.stopIds,
    preference,
    order: 'optimise',
  });

  it('plans the demo journey across LGF, FF and SF with valid connectors', () => {
    const result = planRoute(graph, request('escalator'));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const floors = new Set(routeNodes(result.route).map(floorOf));
    expect(floors).toEqual(new Set(['LGF', 'UGF', 'FF', 'SF']));
    expect(result.route.connectorsUsed.length).toBeGreaterThanOrEqual(2);
    expect(result.route.legs.every((l) => l.checkpoints.length > 0 && l.instructions.length > 0)).toBe(true);
    expect(result.route.displayedDistanceM % 10).toBe(0);
  });

  it('never walks through a fire node', () => {
    const fire = new Set(graph.nodes.filter((n) => n.kind === 'FIRE').map((n) => n.id));
    for (const preference of ['lift', 'escalator', 'stairs'] as const) {
      const result = planRoute(graph, request(preference));
      expect(result.ok).toBe(true);
      if (result.ok) expect(routeNodes(result.route).some((id) => fire.has(id))).toBe(false);
    }
  });

  it('prefers the chosen connector type for a multi-floor route', () => {
    const multi = scenario('SC-ROUTE-01');
    for (const [preference, type] of [['lift', 'LIFT'], ['escalator', 'ESC'], ['stairs', 'STAIR']] as const) {
      const result = planRoute(graph, { startNodeId: startNode(multi.startLandmarkId), stopIds: multi.stopIds, preference, order: 'optimise' });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.route.connectorsUsed.length).toBeGreaterThanOrEqual(2);
        expect(result.route.connectorsUsed.every((c) => c.type === type), preference).toBe(true);
      }
    }
  });

  it('inserts a refreshments stop and a washroom stop', () => {
    const multi = scenario('SC-FACIL-01');
    const base: RouteRequest = { startNodeId: startNode(multi.startLandmarkId), stopIds: multi.stopIds, preference: 'escalator', order: 'optimise' };
    for (const type of ['refreshments', 'washroom']) {
      const result = insertFacilityStop(graph, base, type);
      expect(result.ok, type).toBe(true);
      if (result.ok) {
        expect(result.route.stopIds).toContain(result.facilityId);
        expect(result.addedCostMs).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('plans 8 stops in under 100 ms (median) on the real graph', () => {
    const stores = graph.placeList.filter((p) => p.kind === 'store');
    const stopIds = Array.from({ length: 8 }, (_, i) => stores[(i * 8 + 3) % stores.length]?.id ?? '');
    expect(new Set(stopIds).size).toBe(8);
    const req: RouteRequest = { startNodeId: startNode('LM-LGF-P-B12'), stopIds, preference: 'escalator', order: 'optimise' };
    for (let i = 0; i < 5; i += 1) planRoute(graph, req);
    const times: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const t0 = performance.now();
      const result = planRoute(graph, req);
      times.push(performance.now() - t0);
      expect(result.ok).toBe(true);
    }
    times.sort((a, b) => a - b);
    const median = ((times[14] ?? 0) + (times[15] ?? 0)) / 2;
    console.info(
      `BENCHMARK real graph planRoute 8 stops, ${graph.nodes.length} nodes: median ${median.toFixed(2)} ms, max ${(times[29] ?? 0).toFixed(2)} ms, node ${process.version}, cpu ${cpus()[0]?.model ?? 'unknown'}`,
    );
    expect(median).toBeLessThan(100);
  });
});
