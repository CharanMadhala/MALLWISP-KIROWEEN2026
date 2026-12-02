import { describe, expect, it } from 'vitest';

import type { ChosenStop } from '../discovery';
import { buildGraph, planRoute } from '../routing';
import type { Graph, GraphData } from '../routing';

import { buildRouteRequest, planFromChoices } from './index';
import type { RoutePlanInput } from './index';

const graphFiles = import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' });
const landmarkFiles = import.meta.glob<{ landmarks: { id: string; nodeId: string }[] }>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' });
const data = Object.values(graphFiles)[0];
if (data === undefined) throw new Error('graph.json missing');
const built = buildGraph(structuredClone(data));
if (!built.ok) throw new Error('graph.json rejected');
const graph: Graph = built.graph;
const landmarks = Object.values(landmarkFiles)[0]?.landmarks ?? [];
const START = landmarks.find((l) => l.id === 'LM-LGF-P-B12')?.nodeId ?? '';

const stop = (storeId: string, itemIds: string[] = [`item-${storeId}`]): ChosenStop => {
  const place = graph.places.get(storeId);
  return { storeId, storeName: place?.name ?? storeId, floor: place?.floor ?? '?', itemIds, productIds: [] };
};
const DEMO = ['ST-FF-001', 'ST-FF-007', 'ST-SF-008'].map((id) => stop(id));
const input = (extra: Partial<RoutePlanInput> = {}): RoutePlanInput => ({
  stops: DEMO,
  startNodeId: START,
  preference: 'escalator',
  manualOrder: null,
  removedStoreIds: [],
  ...extra,
});

describe('demo scenario', () => {
  it('SC-DEMO-01: connected route across LGF, FF and SF that matches the engine, under 100 ms', () => {
    const t0 = performance.now();
    const plan = planFromChoices(graph, input());
    const elapsed = performance.now() - t0;
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(elapsed).toBeLessThan(100);
    const direct = planRoute(graph, { startNodeId: START, stopIds: DEMO.map((s) => s.storeId), preference: 'escalator', order: 'optimise' });
    expect(direct.ok).toBe(true);
    if (!direct.ok) return;
    expect(plan.route).toEqual(direct.route);
    expect(plan.view.sections.map((s) => s.floorId)).toEqual(expect.arrayContaining(['LGF', 'FF', 'SF']));
    expect(plan.view.sections[0]?.entries[0]).toEqual({ kind: 'start', floor: 'LGF' });
    expect(plan.view.totals).toEqual({ distanceM: direct.route.displayedDistanceM, minutes: direct.route.displayedMinutes, stops: 3, floors: 3 });
    expect(plan.view.sections.slice(1).every((s) => s.arrival !== undefined)).toBe(true);
    expect(plan.view.connectors[0]?.text).toMatch(/^Escalator up to /);
    const stops = plan.view.sections.flatMap((s) => s.entries.flatMap((e) => (e.kind === 'stop' ? [e.stop] : [])));
    expect(stops.map((s) => s.order)).toEqual([1, 2, 3]);
    expect(stops.map((s) => s.storeId)).toEqual(plan.orderedStoreIds);
    expect(stops.every((s) => s.addedDistanceM % 10 === 0)).toBe(true);
  });
});

describe('preference, order and removal', () => {
  it('a different preference changes the connectors used', () => {
    const lift = planFromChoices(graph, input({ preference: 'lift' }));
    const stairs = planFromChoices(graph, input({ preference: 'stairs' }));
    expect(lift.ok && stairs.ok).toBe(true);
    if (!lift.ok || !stairs.ok) return;
    expect(lift.view.connectors.some((c) => c.type === 'LIFT')).toBe(true);
    expect(stairs.view.connectors.some((c) => c.type === 'STAIR')).toBe(true);
    expect(lift.view.connectors.map((c) => c.text)[0]).toMatch(/^Lift up to /);
  });

  it('keeps a manual order, also when the preference changes', () => {
    const order = ['ST-SF-008', 'ST-FF-001', 'ST-FF-007'];
    for (const preference of ['escalator', 'lift'] as const) {
      const plan = planFromChoices(graph, input({ manualOrder: order, preference }));
      expect(plan.ok).toBe(true);
      if (plan.ok) {
        expect(plan.orderedStoreIds).toEqual(order);
        expect(plan.request.order).toBe('manual');
      }
    }
  });

  it('drops removed and unknown stores from a manual order and appends new ones', () => {
    const r = buildRouteRequest(input({ manualOrder: ['ST-XX-999', 'ST-SF-008', 'ST-FF-001'], removedStoreIds: ['ST-FF-001'] }), graph);
    expect(r.ok && r.built.request.stopIds).toEqual(['ST-SF-008', 'ST-FF-007']);
  });

  it('removing a stop recalculates without it; removing the last is an error', () => {
    const plan = planFromChoices(graph, input({ removedStoreIds: ['ST-SF-008'] }));
    expect(plan.ok && plan.orderedStoreIds.sort()).toEqual(['ST-FF-001', 'ST-FF-007']);
    const none = planFromChoices(graph, input({ removedStoreIds: DEMO.map((s) => s.storeId) }));
    expect(none.ok).toBe(false);
    if (!none.ok) expect(none.error.code).toBe('no_stops');
  });

  it('optimised order is not worse than the manual reverse', () => {
    const best = planFromChoices(graph, input());
    const manual = planFromChoices(graph, input({ manualOrder: ['ST-SF-008', 'ST-FF-007', 'ST-FF-001'] }));
    expect(best.ok && manual.ok).toBe(true);
    if (best.ok && manual.ok) expect(best.route.totalCostMs).toBeLessThanOrEqual(manual.route.totalCostMs);
  });
});

describe('errors', () => {
  it('more than 8 stops is reported before the engine runs', () => {
    const many = graph.placeList.filter((p) => p.kind === 'store').slice(0, 9).map((p) => stop(p.id));
    const r = planFromChoices(graph, input({ stops: many }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('too_many_stops');
      expect(r.error.message).toMatch(/up to 8/);
    }
  });

  it('stores with no place are reported as unrouted and not sent', () => {
    const r = planFromChoices(graph, input({ stops: [...DEMO, stop('ST-ZZ-001')] }));
    expect(r.ok && r.unrouted.map((s) => s.storeId)).toEqual(['ST-ZZ-001']);
  });

  it('an unknown start node gives a plain message', () => {
    const r = planFromChoices(graph, input({ startNodeId: 'LGF-N999' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: 'unknown_start' });
  });

  it('an unreachable store gives a plain message', () => {
    const broken: GraphData = structuredClone(data);
    const target = graph.places.get('ST-SF-008');
    broken.connectors = broken.connectors.filter((c) => !c.from.startsWith('SF') && !c.to.startsWith('SF'));
    const g = buildGraph(broken);
    expect(g.ok).toBe(true);
    if (!g.ok) return;
    const r = planFromChoices(g.graph, input({ stops: [stop('ST-SF-008')] }));
    expect(target).toBeDefined();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('unreachable');
  });
});

describe('edge cases', () => {
  it('a start at a stop entrance gives a zero-length first leg', () => {
    const entrance = graph.places.get('ST-FF-001')?.nodeId ?? '';
    const r = planFromChoices(graph, input({ startNodeId: entrance, stops: [stop('ST-FF-001')] }));
    expect(r.ok && r.route.legs[0]?.distanceM).toBe(0);
  });
  it('two items from one store make one stop listing both', () => {
    const r = planFromChoices(graph, input({ stops: [stop('ST-FF-001', ['item-1', 'item-2'])] }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.view.sections.flatMap((s) => s.entries).find((e) => e.kind === 'stop')).toMatchObject({ stop: { itemIds: ['item-1', 'item-2'] } });
  });
});
