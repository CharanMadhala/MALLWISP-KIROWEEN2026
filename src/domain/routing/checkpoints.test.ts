import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { extractCheckpoints, headingChangeDeg } from './checkpoints';
import { shortestPaths } from './shortest-path';
import { chainGraph } from './test-support/chain-graph';
import type { ChainOptions, Point } from './test-support/chain-graph';
import { miniGraph } from './test-support/fixtures';
import type { Checkpoint } from './types';

const rad = (deg: number): number => (deg * Math.PI) / 180;

function checkpointsOf(points: Point[], options?: ChainOptions): Checkpoint[] {
  const chain = chainGraph(points, options);
  return extractCheckpoints(chain.graph, chain.nodeIds[0] ?? '', chain.steps);
}

const kinds = (list: Checkpoint[]): string[] => list.map((c) => c.kind);

/** Chain A(0,0), B(20,0), then C turned by `deg` degrees (towards the south) 20 m further. */
function bend(deg: number): Point[] {
  return [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 20 + 20 * Math.cos(rad(deg)), y: 20 * Math.sin(rad(deg)) },
  ];
}

describe('headingChangeDeg', () => {
  it('measures the absolute angle between two directions', () => {
    expect(headingChangeDeg({ x: 1, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90, 9);
    expect(headingChangeDeg({ x: 1, y: 0 }, { x: 0, y: -1 })).toBeCloseTo(90, 9);
    expect(headingChangeDeg({ x: 1, y: 0 }, { x: -1, y: 0 })).toBeCloseTo(180, 9);
    expect(headingChangeDeg({ x: 1, y: 0 }, { x: 2, y: 0 })).toBe(0);
  });
});

describe('turn checkpoints', () => {
  it('keeps a 30 degree turn and a 31 degree turn', () => {
    expect(kinds(checkpointsOf(bend(30)))).toEqual(['turn', 'destination']);
    expect(kinds(checkpointsOf(bend(31)))).toEqual(['turn', 'destination']);
  });

  it('drops a 29 degree turn', () => {
    expect(kinds(checkpointsOf(bend(29)))).toEqual(['destination']);
  });

  it('records floor, distance and node index of a turn', () => {
    const [turn, destination] = checkpointsOf(bend(90));
    expect(turn).toMatchObject({ index: 0, nodeIndex: 1, nodeId: 'LGF-N002', floorId: 'LGF', distanceFromPreviousM: 20 });
    expect(turn?.confirmFloorChange).toBeUndefined();
    expect(destination).toMatchObject({ index: 1, nodeIndex: 2, distanceFromPreviousM: 20 });
  });
});

describe('15 m spacing rule', () => {
  const corner = (firstLegM: number): Point[] => [
    { x: 0, y: 0 },
    { x: firstLegM, y: 0 },
    { x: firstLegM, y: 20 },
  ];

  it('drops a turn 10 m after the start', () => {
    expect(kinds(checkpointsOf(corner(10)))).toEqual(['destination']);
  });

  it('drops a turn 14.9 m after the start and keeps one at 15 m', () => {
    expect(kinds(checkpointsOf(corner(14.9)))).toEqual(['destination']);
    expect(kinds(checkpointsOf(corner(15)))).toEqual(['turn', 'destination']);
  });

  it('keeps counting distance after a dropped turn', () => {
    const list = checkpointsOf([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 30, y: 10 },
    ]);
    // The turn at 10 m is dropped, the next one has 20 m behind it and is kept.
    expect(list.map((c) => [c.kind, c.nodeIndex, c.distanceFromPreviousM])).toEqual([
      ['turn', 2, 20],
      ['destination', 3, 20],
    ]);
  });
});

describe('junction checkpoints', () => {
  const straight: Point[] = [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 40, y: 0 },
  ];
  const spur = { 1: { x: 20, y: 10 } };

  it('keeps a junction of degree 3 where the corridor changes', () => {
    expect(kinds(checkpointsOf(straight, { spurs: spur, corridors: ['R1', 'R2'] }))).toEqual(['junction', 'destination']);
  });

  it('ignores a junction on the same corridor', () => {
    expect(kinds(checkpointsOf(straight, { spurs: spur, corridors: ['R1', 'R1'] }))).toEqual(['destination']);
  });

  it('ignores a corridor change at a node of degree 2', () => {
    expect(kinds(checkpointsOf(straight, { corridors: ['R1', 'R2'] }))).toEqual(['destination']);
  });

  it('falls back to a 10 degree heading change without corridor IDs', () => {
    expect(kinds(checkpointsOf(bend(12), { spurs: spur }))).toEqual(['junction', 'destination']);
    expect(kinds(checkpointsOf(bend(9), { spurs: spur }))).toEqual(['destination']);
    expect(kinds(checkpointsOf(straight, { spurs: spur }))).toEqual(['destination']);
  });

  it('uses the fallback when only one edge has a corridor ID', () => {
    expect(kinds(checkpointsOf(bend(12), { spurs: spur, corridors: ['R1', undefined] }))).toEqual(['junction', 'destination']);
  });

  it('reports a node that is both a turn and a junction as a turn', () => {
    expect(kinds(checkpointsOf(bend(90), { spurs: spur, corridors: ['R1', 'R2'] }))).toEqual(['turn', 'destination']);
  });

  it('applies the 15 m rule to junctions', () => {
    const early: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 30, y: 0 },
    ];
    expect(kinds(checkpointsOf(early, { spurs: spur, corridors: ['R1', 'R2'] }))).toEqual(['destination']);
  });
});

describe('destination checkpoint', () => {
  it('is always kept, even right after the start', () => {
    const list = checkpointsOf([
      { x: 0, y: 0 },
      { x: 3, y: 0 },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: 'destination', distanceFromPreviousM: 3 });
  });

  it('exists for a leg with no steps', () => {
    const list = checkpointsOf([{ x: 0, y: 0 }]);
    expect(list).toEqual([
      { index: 0, nodeIndex: 0, nodeId: 'LGF-N001', floorId: 'LGF', kind: 'destination', distanceFromPreviousM: 0 },
    ]);
  });
});

describe('connector checkpoints', () => {
  it('keeps entry and exit with a floor-change confirmation, resets distance after the exit', () => {
    const graph = miniGraph();
    const source = graph.nodeIndex.get('LGF-N013') ?? 0;
    const target = graph.nodeIndex.get('FF-N013') ?? 0;
    const steps = shortestPaths(graph, source, [target], { preference: 'lift' }).pathTo(target) ?? [];
    const list = extractCheckpoints(graph, 'LGF-N013', steps);
    // Walk 5 + 15 + 5 m to the lift, ride LGF to FF (two hops, one ride), walk 5 + 15 + 5 m.
    // LGF-N005 is a dropped turn (5 m behind it); FF-N005 is a turn with 20 m behind it.
    expect(list.map((c) => [c.kind, c.nodeId, c.floorId, c.distanceFromPreviousM])).toEqual([
      ['connector_entry', 'LGF-N009', 'LGF', 25],
      ['connector_exit', 'FF-N009', 'FF', 0],
      ['turn', 'FF-N005', 'FF', 20],
      ['destination', 'FF-N013', 'FF', 5],
    ]);
    expect(list.map((c) => c.confirmFloorChange)).toEqual([undefined, true, undefined, undefined]);
    expect(list.map((c) => c.index)).toEqual([0, 1, 2, 3]);
  });

  it('keeps entry at the leg start and an exit next to an entry of another type', () => {
    const built = buildGraph({
      floors: [
        { id: 'LGF', name: 'Lower Ground Floor', order: 0 },
        { id: 'UGF', name: 'Upper Ground Floor', order: 1 },
        { id: 'FF', name: 'First Floor', order: 2 },
      ],
      nodes: ['LGF', 'UGF', 'FF'].map((floor) => ({ id: `${floor}-N001`, floor, x: 0, y: 0, kind: 'CONNECTOR' as const })),
      edges: [],
      connectors: [
        { id: 'CN-LIFT-01', type: 'LIFT', from: 'LGF-N001', to: 'UGF-N001' },
        { id: 'CN-ESC-01', type: 'ESC', from: 'UGF-N001', to: 'FF-N001' },
      ],
      places: [],
    });
    if (!built.ok) throw new Error('graph must build');
    const { graph } = built;
    const target = graph.nodeIndex.get('FF-N001') ?? 0;
    const steps = shortestPaths(graph, graph.nodeIndex.get('LGF-N001') ?? 0, [target], { preference: 'lift' }).pathTo(target) ?? [];
    const list = extractCheckpoints(graph, 'LGF-N001', steps);
    expect(list.map((c) => [c.kind, c.nodeIndex])).toEqual([
      ['connector_entry', 0],
      ['connector_exit', 1],
      ['connector_entry', 1],
      ['connector_exit', 2],
      ['destination', 2],
    ]);
  });
});
