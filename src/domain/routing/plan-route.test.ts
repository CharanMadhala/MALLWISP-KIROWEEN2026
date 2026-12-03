import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { insertFacilityStop, planRoute, rerouteFrom } from './plan-route';
import { loadFixtureGraph, miniData, miniGraph } from './test-support/fixtures';
import type { Graph, GraphData, Route, RouteRequest } from './types';

function build(data: GraphData): Graph {
  const result = buildGraph(data);
  if (!result.ok) throw new Error('graph must build');
  return result.graph;
}

function request(overrides: Partial<RouteRequest> & Pick<RouteRequest, 'startNodeId' | 'stopIds'>): RouteRequest {
  return { preference: 'lift', order: 'optimise', ...overrides };
}

function planned(graph: Graph, req: RouteRequest): Route {
  const result = planRoute(graph, req);
  if (!result.ok) throw new Error(`expected a route, got ${result.error.code}`);
  return result.route;
}

// Walking costs (ms): 5 m = 4167, 10 m = 8333, 15 m = 12500 per edge, rounded per edge.
describe('planRoute basics', () => {
  it('plans one same-floor stop with exact totals', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'UGF-N009', stopIds: ['ST-UGF-001'] }));
    // 5 + 15 + 5 m = 4167 + 12500 + 4167.
    expect(route.totalCostMs).toBe(20834);
    expect(route.totalTimeMs).toBe(20834);
    expect(route.totalDistanceM).toBe(25);
    expect(route.displayedDistanceM).toBe(30);
    expect(route.displayedMinutes).toBe(1);
    expect(route.stopIds).toEqual(['ST-UGF-001']);
    expect(route.legs[0]?.fromNodeId).toBe('UGF-N009');
    expect(route.legs[0]?.toNodeId).toBe('UGF-N013');
    expect(route.connectorsUsed).toEqual([]);
  });

  it('returns an empty route with cost 0 for zero stops', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'UGF-N009', stopIds: [] }));
    expect(route.legs).toEqual([]);
    expect(route.totalCostMs).toBe(0);
    expect(route.displayedMinutes).toBe(0);
    expect(route.displayedDistanceM).toBe(0);
  });

  it('gives an empty leg when the start is the stop node', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'UGF-N013', stopIds: ['ST-UGF-001'] }));
    expect(route.legs[0]?.steps).toEqual([]);
    expect(route.totalCostMs).toBe(0);
  });

  it('costs 0 between two stops on one node', () => {
    const data = miniData();
    data.places.push({ id: 'ST-UGF-003', name: 'Twin Shop', kind: 'store', floor: 'UGF', x: 20, y: -5, nodeId: 'UGF-N013' });
    const route = planned(build(data), request({ startNodeId: 'UGF-N009', stopIds: ['ST-UGF-003', 'ST-UGF-001'] }));
    expect(route.stopIds).toEqual(['ST-UGF-001', 'ST-UGF-003']);
    expect(route.legs.map((l) => l.costMs)).toEqual([20834, 0]);
  });

  it('collapses duplicate stops to the first occurrence', () => {
    const route = planned(
      miniGraph(),
      request({ startNodeId: 'UGF-N009', stopIds: ['ST-UGF-001', 'ST-UGF-001'], order: 'manual' }),
    );
    expect(route.legs).toHaveLength(1);
  });

  it('plans a multi-floor route and reports the lift ride: lift preferred', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'] }));
    // Walk 25 m (20834) + lift over two floors 76000 + walk 25 m (20834).
    expect(route.totalCostMs).toBe(117668);
    expect(route.totalDistanceM).toBe(50);
    expect(route.displayedMinutes).toBe(2);
    expect(route.connectorsUsed).toEqual([{ type: 'LIFT', fromFloorId: 'LGF', toFloorId: 'FF', legIndex: 0 }]);
  });

  it('prefers the escalator when asked', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'escalator' }));
    // 20834 + 2 x 35000 + 20834.
    expect(route.totalCostMs).toBe(111668);
    expect(route.connectorsUsed).toEqual([{ type: 'ESC', fromFloorId: 'LGF', toFloorId: 'FF', legIndex: 0 }]);
  });

  it('shows real time, not the penalised cost', () => {
    const route = planned(
      miniGraph(),
      request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'escalator', forbid: ['ESC', 'STAIR'] }),
    );
    // Lift forced: time 20834 x 2 + 76000 = 117668; cost 41668 + 3 x 68000 + 3 x 8000 = 269668.
    expect(route.totalTimeMs).toBe(117668);
    expect(route.totalCostMs).toBe(269668);
    expect(route.displayedMinutes).toBe(2);
  });

  it('adds up leg costs into the total', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001', 'ST-UGF-002', 'ST-UGF-001'] }));
    expect(route.totalCostMs).toBe(route.legs.reduce((n, l) => n + l.costMs, 0));
    for (const leg of route.legs) expect(leg.costMs).toBe(leg.steps.reduce((n, s) => n + s.costMs, 0));
  });
});

describe('stop order', () => {
  it('reorders to the cheapest order when optimising', () => {
    const route = planned(miniGraph(), request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-002', 'ST-UGF-001'] }));
    // Start to 001: 5 m = 4167, then 30 m = 25000. The other way costs 20833 + 25000.
    expect(route.stopIds).toEqual(['ST-UGF-001', 'ST-UGF-002']);
    expect(route.totalCostMs).toBe(29167);
  });

  it('keeps the given order when manual', () => {
    const route = planned(
      miniGraph(),
      request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-002', 'ST-UGF-001'], order: 'manual' }),
    );
    expect(route.stopIds).toEqual(['ST-UGF-002', 'ST-UGF-001']);
    expect(route.totalCostMs).toBe(20833 + 25000);
  });

  it('gives the same result whatever the input order of an optimised request', () => {
    const ids = ['ST-FF-001', 'ST-UGF-002', 'ST-LGF-001', 'LM-UGF-FOOD-01'];
    const a = planned(miniGraph(), request({ startNodeId: 'UGF-N005', stopIds: ids }));
    const b = planned(miniGraph(), request({ startNodeId: 'UGF-N005', stopIds: [...ids].reverse() }));
    expect(b).toEqual(a);
  });

  it('accepts exactly 8 stops', () => {
    const graph = miniGraph();
    const ids = graph.placeList.slice(0, 8).map((p) => p.id);
    expect(planRoute(graph, request({ startNodeId: 'UGF-N005', stopIds: ids })).ok).toBe(true);
  });
});

describe('planRoute errors', () => {
  it('rejects an unknown start', () => {
    expect(planRoute(miniGraph(), request({ startNodeId: 'XX-N001', stopIds: [] }))).toEqual({
      ok: false,
      error: { code: 'unknown_start', nodeId: 'XX-N001' },
    });
  });

  it('rejects an unknown stop and names it', () => {
    expect(planRoute(miniGraph(), request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-001', 'ST-NOPE-001'] }))).toEqual({
      ok: false,
      error: { code: 'unknown_stop', stopId: 'ST-NOPE-001' },
    });
  });

  it('rejects more than 8 distinct stops, but not 9 entries with duplicates', () => {
    const graph = miniGraph();
    const ids = graph.placeList.slice(0, 9).map((p) => p.id);
    expect(planRoute(graph, request({ startNodeId: 'UGF-N005', stopIds: ids }))).toEqual({
      ok: false,
      error: { code: 'too_many_stops', count: 9, max: 8 },
    });
    const withDuplicate = [...ids.slice(0, 8), ids[0] ?? ''];
    expect(planRoute(graph, request({ startNodeId: 'UGF-N005', stopIds: withDuplicate })).ok).toBe(true);
  });

  it('allows extra stops beyond 8 only when the request says so (facility stops during navigation)', () => {
    const graph = miniGraph();
    const ids = graph.placeList.slice(0, 9).map((p) => p.id);
    const manual = request({ startNodeId: 'UGF-N005', stopIds: ids, order: 'manual' });
    expect(planRoute(graph, { ...manual, extraStops: 1 }).ok).toBe(true);
    expect(planRoute(graph, { ...manual, extraStops: 0 })).toEqual({ ok: false, error: { code: 'too_many_stops', count: 9, max: 8 } });
    expect(planRoute(graph, { ...manual, extraStops: 1, stopIds: [...ids, 'ST-NOPE-001'] }).ok).toBe(false);
  });

  it('reports unreachable stops with their nodes in a disconnected graph', () => {
    const graph = loadFixtureGraph('invalid', 'routing-disconnected');
    const result = planRoute(graph, request({ startNodeId: 'LGF-N001', stopIds: ['ST-UGF-001', 'ST-LGF-001', 'ST-LGF-002'] }));
    expect(result).toEqual({
      ok: false,
      error: { code: 'unreachable', stopIds: ['ST-LGF-002', 'ST-UGF-001'], nodeIds: ['LGF-N004', 'UGF-N003'] },
    });
  });

  it('returns a partial route when allowed', () => {
    const graph = loadFixtureGraph('invalid', 'routing-disconnected');
    const route = planned(graph, request({ startNodeId: 'LGF-N001', stopIds: ['ST-UGF-001', 'ST-LGF-001'], allowPartial: true }));
    expect(route.stopIds).toEqual(['ST-LGF-001']);
    expect(route.skippedStops).toEqual([{ stopId: 'ST-UGF-001', nodeId: 'UGF-N003' }]);
    expect(route.totalCostMs).toBe(16666);
  });

  it('handles unreachable stops in manual order, with and without partial', () => {
    const graph = loadFixtureGraph('invalid', 'routing-disconnected');
    const base = request({ startNodeId: 'LGF-N001', stopIds: ['ST-UGF-001', 'ST-LGF-001'], order: 'manual' });
    expect(planRoute(graph, base)).toEqual({
      ok: false,
      error: { code: 'unreachable', stopIds: ['ST-UGF-001'], nodeIds: ['UGF-N003'] },
    });
    const route = planned(graph, { ...base, allowPartial: true });
    expect(route.stopIds).toEqual(['ST-LGF-001']);
    expect(route.skippedStops.map((s) => s.stopId)).toEqual(['ST-UGF-001']);
  });

  it('reports no feasible order when one-way connectors strand both stops', () => {
    const data: GraphData = {
      floors: [
        { id: 'LGF', name: 'Lower Ground Floor', order: 0 },
        { id: 'UGF', name: 'Upper Ground Floor', order: 1 },
      ],
      nodes: [
        { id: 'LGF-N001', floor: 'LGF', x: 0, y: 0, kind: 'CORRIDOR' },
        { id: 'UGF-N001', floor: 'UGF', x: 0, y: 0, kind: 'ENTRANCE' },
        { id: 'UGF-N002', floor: 'UGF', x: 50, y: 0, kind: 'ENTRANCE' },
      ],
      edges: [],
      connectors: [
        { id: 'CN-STAIR-01', type: 'STAIR', from: 'LGF-N001', to: 'UGF-N001' },
        { id: 'CN-STAIR-02', type: 'STAIR', from: 'LGF-N001', to: 'UGF-N002' },
      ],
      places: [
        { id: 'ST-UGF-001', name: 'A', kind: 'store', floor: 'UGF', x: 0, y: 0, nodeId: 'UGF-N001' },
        { id: 'ST-UGF-002', name: 'B', kind: 'store', floor: 'UGF', x: 50, y: 0, nodeId: 'UGF-N002' },
      ],
    };
    const graph = build(data);
    const both = request({ startNodeId: 'LGF-N001', stopIds: ['ST-UGF-001', 'ST-UGF-002'] });
    expect(planRoute(graph, both)).toEqual({ ok: false, error: { code: 'no_feasible_order' } });
    // One stop alone is fine: 25 s for the stairs.
    expect(planned(graph, { ...both, stopIds: ['ST-UGF-001'], preference: 'stairs' }).totalCostMs).toBe(25000);
  });
});

describe('insertFacilityStop', () => {
  it('chooses the middle position when the facility lies on the way', () => {
    const graph = miniGraph();
    const req = request({ startNodeId: 'UGF-N009', stopIds: ['ST-UGF-001', 'ST-UGF-002'] });
    const result = insertFacilityStop(graph, req, 'cafe');
    if (!result.ok) throw new Error('expected insertion');
    // The cafe is on the corridor between the two stores: 12500 + 12500 - 25000 = 0.
    expect(result.facilityId).toBe('LM-UGF-FOOD-01');
    expect(result.position).toBe(1);
    expect(result.addedCostMs).toBe(0);
    expect(result.route.stopIds).toEqual(['ST-UGF-001', 'LM-UGF-FOOD-01', 'ST-UGF-002']);
    expect(result.route.totalCostMs).toBe(planned(graph, req).totalCostMs + result.addedCostMs);
  });

  it('chooses the cheapest instance among several', () => {
    const graph = miniGraph();
    const req = request({ startNodeId: 'UGF-N001', stopIds: ['ST-UGF-001'] });
    const result = insertFacilityStop(graph, req, 'washroom');
    if (!result.ok) throw new Error('expected insertion');
    // West washroom first: 12500 + 29167 - 16667 = 25000. East washroom first: 50000.
    expect(result.facilityId).toBe('LM-UGF-WC-01');
    expect(result.position).toBe(0);
    expect(result.addedCostMs).toBe(25000);
    expect(result.route.totalCostMs).toBe(12500 + 29167);
  });

  it('appends after the last stop when that is cheapest, and breaks ties by place ID', () => {
    const graph = miniGraph();
    const req = request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-001', 'ST-UGF-002'] });
    const result = insertFacilityStop(graph, req, 'washroom');
    if (!result.ok) throw new Error('expected insertion');
    // After the last stop either UGF washroom adds 29167; the lower ID wins.
    expect(result.position).toBe(2);
    expect(result.facilityId).toBe('LM-UGF-WC-01');
    expect(result.addedCostMs).toBe(29167);
    expect(result.route.totalCostMs).toBe(29167 + 29167);
  });

  it("with position 'next' the facility becomes the first stop even when the end is cheaper (S11)", () => {
    const graph = miniGraph();
    const req = request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-001', 'ST-UGF-002'] });
    const result = insertFacilityStop(graph, req, 'washroom', { position: 'next' });
    if (!result.ok) throw new Error('expected insertion');
    expect(result.position).toBe(0);
    expect(result.route.stopIds[0]).toBe(result.facilityId);
    expect([...result.route.stopIds.slice(1)].sort()).toEqual(['ST-UGF-001', 'ST-UGF-002']);
    expect(result.addedCostMs).toBeGreaterThanOrEqual(0);
  });

  it('reports no_facility for an unknown type', () => {
    const result = insertFacilityStop(miniGraph(), request({ startNodeId: 'UGF-N005', stopIds: [] }), 'sauna');
    expect(result).toEqual({ ok: false, error: { code: 'no_facility', facilityType: 'sauna' } });
  });

  it('reports unreachable when no instance can be reached', () => {
    const req = request({ startNodeId: 'LGF-N005', stopIds: ['ST-LGF-001'], forbid: ['LIFT', 'ESC', 'STAIR'] });
    expect(insertFacilityStop(miniGraph(), req, 'washroom')).toEqual({
      ok: false,
      error: {
        code: 'unreachable',
        stopIds: ['LM-FF-WC-01', 'LM-UGF-WC-01', 'LM-UGF-WC-02'],
        nodeIds: ['FF-N017', 'UGF-N017', 'UGF-N015'],
      },
    });
  });

  it('passes planning errors through', () => {
    const req = request({ startNodeId: 'NOPE', stopIds: [] });
    expect(insertFacilityStop(miniGraph(), req, 'washroom')).toEqual({
      ok: false,
      error: { code: 'unknown_start', nodeId: 'NOPE' },
    });
  });
});

describe('rerouteFrom', () => {
  it('plans the remaining stops from the new start', () => {
    const graph = miniGraph();
    const previous = request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001', 'ST-UGF-001'] });
    const result = rerouteFrom(graph, previous, 'UGF-N005', ['ST-FF-001']);
    if (!result.ok) throw new Error('expected a route');
    // Walk 20 m (16667) + lift one floor (68000) + walk 25 m (20834).
    expect(result.route.startNodeId).toBe('UGF-N005');
    expect(result.route.totalCostMs).toBe(105501);
  });

  it('keeps a manual order', () => {
    const graph = miniGraph();
    const previous = request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-002', 'ST-UGF-001'], order: 'manual' });
    const result = rerouteFrom(graph, previous, 'UGF-N009', ['ST-UGF-002', 'ST-UGF-001']);
    if (!result.ok) throw new Error('expected a route');
    expect(result.route.stopIds).toEqual(['ST-UGF-002', 'ST-UGF-001']);
  });

  it('reorders when the previous request was optimised', () => {
    const graph = miniGraph();
    const previous = request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-001', 'ST-UGF-002'] });
    const result = rerouteFrom(graph, previous, 'UGF-N014', ['ST-UGF-001', 'ST-UGF-002']);
    if (!result.ok) throw new Error('expected a route');
    expect(result.route.stopIds).toEqual(['ST-UGF-002', 'ST-UGF-001']);
  });

  it('keeps preference and forbidden types', () => {
    const graph = miniGraph();
    const previous = request({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'stairs', forbid: ['LIFT', 'ESC'] });
    const result = rerouteFrom(graph, previous, 'LGF-N005', ['ST-FF-001']);
    if (!result.ok) throw new Error('expected a route');
    expect(result.route.connectorsUsed.map((c) => c.type)).toEqual(['STAIR']);
  });

  it('rejects an unknown start node', () => {
    const previous = request({ startNodeId: 'UGF-N005', stopIds: ['ST-UGF-001'] });
    expect(rerouteFrom(miniGraph(), previous, 'UGF-N999', ['ST-UGF-001'])).toEqual({
      ok: false,
      error: { code: 'unknown_start', nodeId: 'UGF-N999' },
    });
  });
});
