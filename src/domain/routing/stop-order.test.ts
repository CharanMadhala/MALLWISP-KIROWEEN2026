import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { orderStops } from './stop-order';
import { bruteForce, costMatrix, orderCost, permutations } from './test-support/cost-matrix';
import { buildGridData } from './test-support/grid-graph';
import { miniGraph } from './test-support/fixtures';
import type { Graph } from './types';

function gridGraph(seed: number): Graph {
  const built = buildGraph(buildGridData({ floors: 3, cols: 5, rows: 4, seed, storesPerFloor: 4 }));
  if (!built.ok) throw new Error('grid must build');
  return built.graph;
}

describe('orderStops', () => {
  it('returns an empty order for no stops', () => {
    expect(orderStops([], [])).toEqual({ order: [], costMs: 0 });
  });

  it('returns the single stop', () => {
    expect(orderStops([7], [[0]])).toEqual({ order: [0], costMs: 7 });
  });

  it('finds the cheapest order on a hand-made asymmetric matrix', () => {
    // Orders and costs: 0,1,2 = 1+2+3 = 6; 0,2,1 = 1+9+1 = 11; 1,0,2 = 5+4+9 = 18;
    // 1,2,0 = 5+3+6 = 14; 2,0,1 = 2+6+2 = 10; 2,1,0 = 2+1+4 = 7.
    const startCosts = [1, 5, 2];
    const costs = [
      [0, 2, 9],
      [4, 0, 3],
      [6, 1, 0],
    ];
    expect(orderStops(startCosts, costs)).toEqual({ order: [0, 1, 2], costMs: 6 });
  });

  it('breaks ties by the lexicographically smallest order', () => {
    const flat = [
      [0, 5, 5],
      [5, 0, 5],
      [5, 5, 0],
    ];
    expect(orderStops([5, 5, 5], flat)?.order).toEqual([0, 1, 2]);
    // Order 1,0,2 and 1,2,0 both cost 6 + 1 + 1... only 1 first is cheap, then tie between 0 and 2.
    const second = [
      [0, 9, 1],
      [1, 0, 1],
      [1, 9, 0],
    ];
    expect(orderStops([9, 1, 9], second)).toEqual({ order: [1, 0, 2], costMs: 1 + 1 + 1 });
  });

  it('avoids infinite entries when a finite order exists', () => {
    const costs = [
      [0, Infinity, 4],
      [3, 0, Infinity],
      [Infinity, 2, 0],
    ];
    // Only 0 -> 2 -> 1 is finite after starting at 0.
    expect(orderStops([1, Infinity, Infinity], costs)).toEqual({ order: [0, 2, 1], costMs: 1 + 4 + 2 });
  });

  it('returns null when every order is infinite', () => {
    const costs = [
      [0, Infinity],
      [Infinity, 0],
    ];
    expect(orderStops([1, 1], costs)).toBeNull();
    expect(orderStops([Infinity], [[0]])).toBeNull();
  });

  it('handles the planner limit of 8 stops', () => {
    const n = 8;
    const costs = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Math.abs(i - j))));
    const result = orderStops(Array.from({ length: n }, (_, i) => i + 1), costs);
    // Walking 0..7 in order costs 1 + 7 x 1 = 8.
    expect(result).toEqual({ order: [0, 1, 2, 3, 4, 5, 6, 7], costMs: 8 });
  });
});

describe('orderStops against brute force', () => {
  const mini = miniGraph();
  const stopPool = ['ST-FF-003', 'ST-UGF-001', 'LM-UGF-WC-02', 'ST-LGF-001', 'LM-FF-WC-01', 'ST-FF-002', 'ST-UGF-002'];

  for (const preference of ['lift', 'escalator', 'stairs'] as const) {
    it(`matches the best of all orders for 1 to 7 stops on the fixture (${preference})`, () => {
      for (let count = 1; count <= 7; count += 1) {
        const ids = stopPool.slice(0, count).sort();
        const matrix = costMatrix(mini, 'LGF-N005', ids, { preference });
        const result = orderStops(matrix.startCosts, matrix.costs);
        const reference = bruteForce(matrix);
        expect(result?.costMs).toBe(reference.costMs);
        expect(result?.order).toEqual(reference.order);
        expect(orderCost(matrix, result?.order ?? [])).toBe(reference.costMs);
      }
    });
  }

  it('matches brute force on generated grids', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const graph = gridGraph(seed);
      for (const count of [2, 4, 6, 7]) {
        const ids = [...new Set(graph.placeList.map((p) => p.id))].slice(0, count).sort();
        const matrix = costMatrix(graph, 'LGF-N0001', ids, { preference: 'escalator' });
        const result = orderStops(matrix.startCosts, matrix.costs);
        expect(result?.costMs).toBe(bruteForce(matrix).costMs);
      }
    }
  });

  it('enumerates every permutation once', () => {
    expect(new Set(permutations(5).map((p) => p.join())).size).toBe(120);
  });
});
