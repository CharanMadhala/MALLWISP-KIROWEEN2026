import { describe, expect, it } from 'vitest';
import type { ChosenStop } from '../../domain/discovery';
import { buildGraph } from '../../domain/routing';
import type { Graph, GraphData } from '../../domain/routing';
import { MIN_STAGE_MS, STAGES, finalStage, runPlanner, statusAt } from './planner';

const graphFiles = import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' });
const landmarkFiles = import.meta.glob<{ landmarks: { id: string; nodeId: string }[] }>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' });
const raw = Object.values(graphFiles)[0];
if (raw === undefined) throw new Error('graph.json missing');
const built = buildGraph(structuredClone(raw));
if (!built.ok) throw new Error('graph.json rejected');
const graph: Graph = built.graph;
const START = Object.values(landmarkFiles)[0]?.landmarks.find((l) => l.id === 'LM-LGF-P-B12')?.nodeId ?? '';

const stop = (storeId: string): ChosenStop => {
  const place = graph.places.get(storeId);
  return { storeId, storeName: place?.name ?? storeId, floor: place?.floor ?? '?', itemIds: [`i-${storeId}`], productIds: [] };
};
const DEMO = ['ST-FF-001', 'ST-FF-007', 'ST-SF-008'].map(stop);
const base = { stops: DEMO, startNodeId: START, preference: 'escalator' as const, manualOrder: null, removedStoreIds: [] };

describe('runPlanner', () => {
  it('runs all four stages on the demo trip and reports the real outcome of each', () => {
    const run = runPlanner(graph, base);
    expect(run.ok).toBe(true);
    if (!run.ok) return;
    expect(run.outcomes).toHaveLength(STAGES.length);
    expect(run.outcomes[0]?.detail).toBe('Matched 3 stores to the mall map');
    expect(run.outcomes[1]?.detail).toBe('Put 3 stops in order');
    expect(run.outcomes[2]?.detail).toBe(`${String(run.plan.view.connectors.length)} floor changes`);
    const checkpoints = run.plan.route.legs.reduce((n, leg) => n + leg.checkpoints.length, 0);
    expect(checkpoints).toBeGreaterThan(0);
    expect(run.outcomes[3]?.detail).toBe(`${String(checkpoints)} checkpoints`);
    expect(finalStage(run)).toBe(4);
  });

  it('fails at stage 2 for a start that is not on the map, and reports no later stage', () => {
    const run = runPlanner(graph, { ...base, startNodeId: 'LGF-N999' });
    expect(run.ok).toBe(false);
    if (run.ok) return;
    expect(run.failedStage).toBe(1);
    expect(run.error.code).toBe('unknown_start');
    expect(run.outcomes).toHaveLength(0);
  });

  it('fails at stage 1 when every store was removed, or there are more than 8', () => {
    const none = runPlanner(graph, { ...base, removedStoreIds: DEMO.map((s) => s.storeId) });
    expect(none.ok === false && none.failedStage === 0 && none.error.code === 'no_stops').toBe(true);
    const many = [...graph.places.values()].filter((p) => p.id.startsWith('ST-')).slice(0, 9).map((p) => stop(p.id));
    const tooMany = runPlanner(graph, { ...base, stops: many });
    expect(tooMany.ok === false && tooMany.failedStage === 0 && tooMany.error.code === 'too_many_stops').toBe(true);
  });

  it('statusAt is running until the final stage, then done or failed', () => {
    const ok = runPlanner(graph, base);
    expect([0, 1, 2, 3].map((s) => statusAt(ok, s))).toEqual(['running', 'running', 'running', 'running']);
    expect(statusAt(ok, 4)).toBe('done');
    const bad = runPlanner(graph, { ...base, startNodeId: 'LGF-N999' });
    expect(statusAt(bad, 0)).toBe('running');
    expect(statusAt(bad, 1)).toBe('failed');
  });

  it('shows each stage for at least 1200 ms (S11: about twice as slow)', () => {
    expect(MIN_STAGE_MS).toBe(1200);
  });
});
