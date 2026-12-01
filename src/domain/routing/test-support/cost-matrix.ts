import { shortestPaths } from '../shortest-path';
import type { SearchOptions } from '../shortest-path';
import type { Graph } from '../types';

export interface CostMatrix {
  startCosts: number[];
  costs: number[][];
}

function nodeRank(graph: Graph, nodeId: string): number {
  const rank = graph.nodeIndex.get(nodeId);
  if (rank === undefined) throw new Error(`unknown node ${nodeId}`);
  return rank;
}

/** Pairwise penalised costs from independent single-target searches. */
export function costMatrix(graph: Graph, startNodeId: string, placeIds: readonly string[], options: SearchOptions): CostMatrix {
  const ranks = placeIds.map((id) => {
    const place = graph.places.get(id);
    if (place === undefined) throw new Error(`unknown place ${id}`);
    return nodeRank(graph, place.nodeId);
  });
  const from = (source: number): number[] => {
    const result = shortestPaths(graph, source, ranks, options);
    return ranks.map((r) => result.costMs(r));
  };
  return { startCosts: from(nodeRank(graph, startNodeId)), costs: ranks.map((r) => from(r)) };
}

export function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (const rest of permutations(n - 1)) {
    for (let i = 0; i <= rest.length; i += 1) out.push([...rest.slice(0, i), n - 1, ...rest.slice(i)]);
  }
  return out;
}

export function orderCost(matrix: CostMatrix, order: readonly number[]): number {
  let total = 0;
  let previous = -1;
  for (const stop of order) {
    total += previous === -1 ? (matrix.startCosts[stop] ?? Infinity) : (matrix.costs[previous]?.[stop] ?? Infinity);
    previous = stop;
  }
  return total;
}

/** Cheapest order cost and the lexicographically smallest order reaching it, by trying all orders. */
export function bruteForce(matrix: CostMatrix): { costMs: number; order: number[] } {
  let best = { costMs: Infinity, order: [] as number[] };
  const all = permutations(matrix.startCosts.length).sort((a, b) => {
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return (a[i] ?? 0) - (b[i] ?? 0);
    return 0;
  });
  for (const order of all) {
    const cost = orderCost(matrix, order);
    if (cost < best.costMs) best = { costMs: cost, order };
  }
  return best;
}
