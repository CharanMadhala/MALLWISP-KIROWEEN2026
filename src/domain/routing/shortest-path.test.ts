import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { shortestPaths } from './shortest-path';
import type { SearchOptions } from './shortest-path';
import { loadFixtureGraph, miniData, miniGraph } from './test-support/fixtures';
import type { Graph, GraphData, PathStep } from './types';

function rank(graph: Graph, id: string): number {
  const i = graph.nodeIndex.get(id);
  if (i === undefined) throw new Error(`unknown node ${id}`);
  return i;
}

function run(graph: Graph, from: string, to: string, options: SearchOptions) {
  const result = shortestPaths(graph, rank(graph, from), [rank(graph, to)], options);
  const target = rank(graph, to);
  return { costMs: result.costMs(target), steps: result.pathTo(target) };
}

const nodes = (steps: PathStep[] | null): string[] => (steps ?? []).map((s) => s.to);
const types = (steps: PathStep[] | null): string[] => (steps ?? []).map((s) => s.type);

function build(data: GraphData): Graph {
  const result = buildGraph(data);
  if (!result.ok) throw new Error('graph must build');
  return result.graph;
}

// Hand-derived costs (design 4): walking is round(length / 1.2 * 1000) ms per edge,
// so 5 m = 4167, 10 m = 8333, 15 m = 12500. Connector hops: ESC 35 s, STAIR 25 s,
// LIFT 60 s wait per ride + 8 s per floor. Non-preferred connectors cost 3 times.
describe('walking cost', () => {
  it('sums rounded edge times along the shortest corridor', () => {
    const { costMs, steps } = run(miniGraph(), 'UGF-N001', 'UGF-N002', { preference: 'lift' });
    expect(nodes(steps)).toEqual(['UGF-N005', 'UGF-N002']);
    expect(costMs).toBe(25000);
    expect(steps?.map((s) => s.timeMs)).toEqual([12500, 12500]);
    expect(steps?.reduce((n, s) => n + s.lengthM, 0)).toBe(30);
  });

  it('rounds each edge before summing', () => {
    // 5 + 15 + 5 m: 4167 + 12500 + 4167 ms.
    const { costMs } = run(miniGraph(), 'UGF-N009', 'UGF-N013', { preference: 'lift' });
    expect(costMs).toBe(20834);
  });

  it('returns cost 0 and no steps when the target is the source', () => {
    const { costMs, steps } = run(miniGraph(), 'FF-N005', 'FF-N005', { preference: 'stairs' });
    expect(costMs).toBe(0);
    expect(steps).toEqual([]);
  });

  it('handles a graph with a single node', () => {
    const graph = build({
      floors: [{ id: 'LGF', name: 'Lower Ground Floor', order: 0 }],
      nodes: [{ id: 'LGF-N001', floor: 'LGF', x: 0, y: 0, kind: 'CORRIDOR' }],
      edges: [],
      connectors: [],
      places: [],
    });
    const { costMs, steps } = run(graph, 'LGF-N001', 'LGF-N001', { preference: 'lift' });
    expect(costMs).toBe(0);
    expect(steps).toEqual([]);
  });
});

describe('connector preferences', () => {
  const trip = ['LGF-N009', 'UGF-N009'] as const;

  it('uses the lift when the lift is preferred: 60 s wait + 8 s', () => {
    const { costMs, steps } = run(miniGraph(), ...trip, { preference: 'lift' });
    expect(types(steps)).toEqual(['LIFT']);
    expect(costMs).toBe(68000);
  });

  it('uses the escalator when it is preferred: walk 40 m each way + 35 s', () => {
    // 5 + 15 + 15 + 5 m = 4167 + 12500 + 12500 + 4167 = 33334 ms, twice, plus 35000.
    const { costMs, steps } = run(miniGraph(), ...trip, { preference: 'escalator' });
    expect(types(steps)).toContain('ESC');
    expect(types(steps)).not.toContain('LIFT');
    expect(costMs).toBe(33334 * 2 + 35000);
  });

  it('uses the stairs when they are preferred: walk 60 m each way + 25 s', () => {
    // 4167 + 2 x 8333 + 2 x 12500 + ... : 5 + 50 + 5 m = 4167 + 41666 + 4167 = 50000 ms each way.
    const { costMs, steps } = run(miniGraph(), ...trip, { preference: 'stairs' });
    expect(types(steps)).toContain('STAIR');
    expect(costMs).toBe(50000 * 2 + 25000);
  });

  it('keeps real time apart from the penalised cost', () => {
    // Only the lift is allowed, but escalators are preferred: cost is 3 x 68000, time is 68000.
    const { costMs, steps } = run(miniGraph(), ...trip, { preference: 'escalator', forbid: ['ESC', 'STAIR'] });
    expect(costMs).toBe(204000);
    expect(steps).toHaveLength(1);
    expect(steps?.[0]?.timeMs).toBe(68000);
    expect(steps?.[0]?.costMs).toBe(204000);
  });

  it('picks the cheaper non-preferred connector when it is clearly better', () => {
    // Lift preferred, but UGF-N010 to FF-N010: the escalator is 35 s x 3 = 105 s,
    // the lift needs 2 x 33334 ms of walking + 68 s = 134.668 s.
    const { costMs, steps } = run(miniGraph(), 'UGF-N010', 'FF-N010', { preference: 'lift' });
    expect(types(steps)).toEqual(['ESC']);
    expect(costMs).toBe(105000);
    expect(steps?.[0]?.timeMs).toBe(35000);
  });

  it('keeps the preferred stairs while the cost is within the multiplier', () => {
    // UGF-N009 to FF-N009 with stairs preferred: stairs 125 s beat the lift (3 x 68 s).
    const { costMs, steps } = run(miniGraph(), 'UGF-N009', 'FF-N009', { preference: 'stairs' });
    expect(types(steps)).toContain('STAIR');
    expect(costMs).toBe(125000);
  });

  it('falls back to a non-preferred type when the preferred one does not exist', () => {
    const data = miniData();
    data.connectors = data.connectors.filter((c) => c.type !== 'STAIR');
    const { costMs, steps } = run(build(data), 'UGF-N009', 'FF-N009', { preference: 'stairs' });
    // Escalator: 3 x 35 s + 2 x 33334 ms = 171668 ms beats the lift at 3 x 68 s.
    expect(types(steps)).toContain('ESC');
    expect(costMs).toBe(171668);
  });
});

describe('forbidden connector types', () => {
  it('never relaxes a forbidden type', () => {
    const { steps } = run(miniGraph(), 'LGF-N009', 'UGF-N009', { preference: 'lift', forbid: ['LIFT'] });
    expect(types(steps)).not.toContain('LIFT');
    // Lift preferred and forbidden: escalator costs 3 x 35 s + 66668 ms = 171668 ms.
    expect(run(miniGraph(), 'LGF-N009', 'UGF-N009', { preference: 'lift', forbid: ['LIFT'] }).costMs).toBe(171668);
  });

  it('is unreachable when every connector type is forbidden', () => {
    const { costMs, steps } = run(miniGraph(), 'LGF-N001', 'UGF-N001', {
      preference: 'lift',
      forbid: ['LIFT', 'ESC', 'STAIR'],
    });
    expect(costMs).toBe(Infinity);
    expect(steps).toBeNull();
  });
});

describe('lift rides', () => {
  it('charges the wait once for a ride over two floors: 60 + 2 x 8 s', () => {
    const { costMs, steps } = run(miniGraph(), 'LGF-N009', 'FF-N009', { preference: 'lift' });
    expect(types(steps)).toEqual(['LIFT', 'LIFT']);
    expect(steps?.map((s) => s.timeMs)).toEqual([68000, 8000]);
    expect(costMs).toBe(76000);
  });

  it('charges the wait again after leaving the lift and boarding another ride', () => {
    // Remove the UGF-N009 to FF-N009 lift hop so the second ride must start from a walk
    // through the escalator lobby: not a continuing ride, so it pays the wait again.
    const data = miniData();
    data.connectors = data.connectors.filter((c) => !(c.type === 'LIFT' && c.from === 'UGF-N009' && c.to === 'FF-N009'));
    data.connectors.push({ id: 'CN-LIFT-90', type: 'LIFT', from: 'UGF-N010', to: 'FF-N010' });
    const graph = build(data);
    const { costMs, steps } = run(graph, 'LGF-N009', 'FF-N010', { preference: 'lift', forbid: ['ESC', 'STAIR'] });
    // Lift LGF to UGF 68 s, walk 40 m = 33334 ms, second lift ride 68 s.
    expect(types(steps)).toEqual(['LIFT', 'WALK', 'WALK', 'WALK', 'WALK', 'LIFT']);
    expect(costMs).toBe(68000 + 33334 + 68000);
  });
});

describe('directed connectors', () => {
  it('does not use an escalator backwards', () => {
    const data = miniData();
    data.connectors = data.connectors.filter((c) => c.type === 'ESC' && !['CN-ESC-03', 'CN-ESC-04'].includes(c.id));
    const graph = build(data);
    const up = run(graph, 'LGF-N010', 'UGF-N010', { preference: 'escalator' });
    expect(up.costMs).toBe(35000);
    const down = run(graph, 'UGF-N010', 'LGF-N010', { preference: 'escalator' });
    expect(down.costMs).toBe(Infinity);
    expect(down.steps).toBeNull();
  });
});

describe('fire nodes', () => {
  it('has no path to a fire node', () => {
    const { costMs, steps } = run(miniGraph(), 'UGF-N001', 'UGF-N012', { preference: 'stairs' });
    expect(costMs).toBe(Infinity);
    expect(steps).toBeNull();
  });

  it('never enters a fire node even if an arc to it exists', () => {
    const graph = miniGraph();
    const fire = rank(graph, 'UGF-N012');
    const from = rank(graph, 'UGF-N004');
    const arcs = graph.arcs.map((list) => [...list]);
    arcs[from]?.push({ to: fire, kind: 'WALK', id: 'E-BAD', lengthM: 1, walkTimeMs: 1 });
    const tampered: Graph = { ...graph, arcs };
    const result = shortestPaths(tampered, from, [fire], { preference: 'lift' });
    expect(result.costMs(fire)).toBe(Infinity);
  });

  it('never routes through any fire node on any path, whatever the preference', () => {
    const graph = miniGraph();
    const fireIds = new Set(graph.nodes.filter((n) => n.kind === 'FIRE').map((n) => n.id));
    for (const preference of ['lift', 'escalator', 'stairs'] as const) {
      const result = shortestPaths(graph, rank(graph, 'LGF-N001'), null, { preference });
      for (let t = 0; t < graph.nodes.length; t += 1) {
        for (const step of result.pathTo(t) ?? []) {
          expect(fireIds.has(step.from) || fireIds.has(step.to)).toBe(false);
        }
      }
    }
  });
});

describe('unreachable and deterministic results', () => {
  it('reports an unreachable node as Infinity and null, without throwing', () => {
    const graph = loadFixtureGraph('invalid', 'routing-disconnected');
    expect(run(graph, 'LGF-N001', 'UGF-N001', { preference: 'lift' })).toEqual({ costMs: Infinity, steps: null });
    expect(run(graph, 'LGF-N001', 'LGF-N004', { preference: 'lift' }).costMs).toBe(Infinity);
    expect(run(graph, 'LGF-N001', 'LGF-N003', { preference: 'lift' }).costMs).toBe(16666);
  });

  it('breaks an equal-cost tie by the lower node rank', () => {
    // UGF-N001 to UGF-N003 is 50 m by two routes of equal cost. The route through
    // UGF-N007 (lower rank than UGF-N008) must win, every time.
    const graph = miniGraph();
    const first = run(graph, 'UGF-N001', 'UGF-N003', { preference: 'lift' });
    expect(nodes(first.steps)).toEqual(['UGF-N016', 'UGF-N004', 'UGF-N007', 'UGF-N003']);
    expect(first.costMs).toBe(8333 + 8333 + 12500 + 12500);
    for (let i = 0; i < 5; i += 1) {
      expect(run(graph, 'UGF-N001', 'UGF-N003', { preference: 'lift' })).toEqual(first);
    }
  });

  it('gives the same cost and path with and without early stopping', () => {
    const graph = miniGraph();
    const source = rank(graph, 'LGF-N013');
    const target = rank(graph, 'FF-N014');
    const stopped = shortestPaths(graph, source, [target], { preference: 'escalator' });
    const full = shortestPaths(graph, source, null, { preference: 'escalator' });
    expect(stopped.costMs(target)).toBe(full.costMs(target));
    expect(stopped.pathTo(target)).toEqual(full.pathTo(target));
  });

  it('uses only edges and connectors that exist in the graph', () => {
    const graph = miniGraph();
    const result = shortestPaths(graph, rank(graph, 'LGF-N013'), null, { preference: 'stairs' });
    const known = new Set([...graph.edges.keys(), ...miniData().connectors.map((c) => c.id)]);
    for (let t = 0; t < graph.nodes.length; t += 1) {
      for (const step of result.pathTo(t) ?? []) expect(known.has(step.id)).toBe(true);
    }
  });
});
