import { ROUTING_CONFIG } from './config';
import type { RoutingConfig } from './config';
import type { Arc, ConnectorType, Graph, PathStep, Preference } from './types';

export interface SearchOptions {
  preference: Preference;
  forbid?: readonly ConnectorType[];
}

export interface SearchResult {
  /** Rank of the source node. */
  source: number;
  /** Penalised cost in ms to reach a node, or Infinity when it is unreachable. */
  costMs: (target: number) => number;
  /** Steps from the source to a node, or null when it is unreachable. */
  pathTo: (target: number) => PathStep[] | null;
}

const PREFERRED_TYPE: Record<Preference, ConnectorType> = {
  lift: 'LIFT',
  escalator: 'ESC',
  stairs: 'STAIR',
};

/** Binary min-heap ordered by (cost, state). The state key is node rank * 2 + ride flag. */
class MinHeap {
  private costs: number[] = [];
  private states: number[] = [];

  get size(): number {
    return this.costs.length;
  }

  push(cost: number, state: number): void {
    let i = this.costs.length;
    this.costs.push(cost);
    this.states.push(state);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(i, parent)) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  /** Removes the smallest entry. The heap must not be empty. */
  pop(): { cost: number; state: number } {
    const cost = this.costs[0] ?? Infinity;
    const state = this.states[0] ?? -1;
    const lastCost = this.costs.pop();
    const lastState = this.states.pop();
    if (this.costs.length > 0 && lastCost !== undefined && lastState !== undefined) {
      this.costs[0] = lastCost;
      this.states[0] = lastState;
      this.siftDown(0);
    }
    return { cost, state };
  }

  private siftDown(start: number): void {
    let i = start;
    const n = this.costs.length;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < n && this.less(left, smallest)) smallest = left;
      if (right < n && this.less(right, smallest)) smallest = right;
      if (smallest === i) return;
      this.swap(i, smallest);
      i = smallest;
    }
  }

  private less(a: number, b: number): boolean {
    const ca = this.costs[a] ?? Infinity;
    const cb = this.costs[b] ?? Infinity;
    return ca < cb || (ca === cb && (this.states[a] ?? 0) < (this.states[b] ?? 0));
  }

  private swap(a: number, b: number): void {
    const cost = this.costs[a] ?? 0;
    const state = this.states[a] ?? 0;
    this.costs[a] = this.costs[b] ?? 0;
    this.states[a] = this.states[b] ?? 0;
    this.costs[b] = cost;
    this.states[b] = state;
  }
}

interface StepCost {
  timeMs: number;
  costMs: number;
}

/** Cost of one arc. A lift step that continues a lift ride pays no wait. */
function arcCost(arc: Arc, riding: boolean, preferred: ConnectorType, config: RoutingConfig): StepCost {
  if (arc.kind === 'WALK') return { timeMs: arc.walkTimeMs, costMs: arc.walkTimeMs };
  const connector = config.connectors[arc.kind];
  const waitMs = arc.kind === 'LIFT' && riding ? 0 : connector.waitS * 1000;
  const timeMs = waitMs + connector.perFloorS * 1000;
  const multiplier = arc.kind === preferred ? 1 : config.nonPreferredMultiplier;
  return { timeMs, costMs: timeMs * multiplier };
}

/**
 * Dijkstra over states (node, ridingLift) from one source. With `targets` the search stops
 * once every target node has been settled; with null it covers the whole reachable graph.
 * Equal-cost ties settle the lowest node rank first, and an equal-cost relaxation keeps the
 * predecessor with the lower state key (lower node rank first).
 */
export function shortestPaths(
  graph: Graph,
  source: number,
  targets: readonly number[] | null,
  options: SearchOptions,
  config: RoutingConfig = ROUTING_CONFIG,
): SearchResult {
  const nodeCount = graph.nodes.length;
  const stateCount = nodeCount * 2;
  const preferred = PREFERRED_TYPE[options.preference];
  const forbidden = new Set<ConnectorType>(options.forbid ?? []);

  const dist = new Float64Array(stateCount).fill(Infinity);
  const settled = new Uint8Array(stateCount);
  const pred = new Int32Array(stateCount).fill(-1);
  const predArc: (Arc | undefined)[] = new Array<Arc | undefined>(stateCount);
  const stepTime = new Float64Array(stateCount);
  const stepCost = new Float64Array(stateCount);
  /** First state of each node to be settled, which is its cheapest one. */
  const bestState = new Int32Array(nodeCount).fill(-1);

  const wanted = new Uint8Array(nodeCount);
  let remaining = 0;
  if (targets !== null) {
    for (const t of targets) {
      if (wanted[t] === 0) {
        wanted[t] = 1;
        remaining += 1;
      }
    }
  }

  const heap = new MinHeap();
  const start = source * 2;
  dist[start] = 0;
  heap.push(0, start);

  while (heap.size > 0) {
    const { cost, state } = heap.pop();
    if (settled[state] === 1) continue;
    settled[state] = 1;
    const node = state >> 1;
    const riding = (state & 1) === 1;
    if (bestState[node] === -1) {
      bestState[node] = state;
      if (wanted[node] === 1) {
        remaining -= 1;
        if (remaining === 0) break;
      }
    }

    for (const arc of graph.arcs[node] ?? []) {
      if (arc.kind !== 'WALK' && forbidden.has(arc.kind)) continue;
      // Defence in depth: buildGraph already rejects arcs that touch a fire node.
      if (graph.nodes[arc.to]?.kind === 'FIRE') continue;
      const next = arc.to * 2 + (arc.kind === 'LIFT' ? 1 : 0);
      if (settled[next] === 1) continue;
      const step = arcCost(arc, riding, preferred, config);
      const candidate = cost + step.costMs;
      const current = dist[next] ?? Infinity;
      const better = candidate < current;
      if (better || (candidate === current && state < (pred[next] ?? -1))) {
        dist[next] = candidate;
        pred[next] = state;
        predArc[next] = arc;
        stepTime[next] = step.timeMs;
        stepCost[next] = step.costMs;
        if (better) heap.push(candidate, next);
      }
    }
  }

  const costMs = (target: number): number => {
    const best = bestState[target] ?? -1;
    return best === -1 ? Infinity : (dist[best] ?? Infinity);
  };

  const pathTo = (target: number): PathStep[] | null => {
    const best = bestState[target] ?? -1;
    if (best === -1) return null;
    const steps: PathStep[] = [];
    for (let s = best; s !== start; s = pred[s] ?? start) {
      const arc = predArc[s];
      const from = graph.nodes[(pred[s] ?? 0) >> 1];
      const to = graph.nodes[s >> 1];
      if (arc === undefined || from === undefined || to === undefined) return null;
      steps.push({
        from: from.id,
        to: to.id,
        type: arc.kind,
        id: arc.id,
        lengthM: arc.lengthM,
        timeMs: stepTime[s] ?? 0,
        costMs: stepCost[s] ?? 0,
      });
    }
    return steps.reverse();
  };

  return { source, costMs, pathTo };
}
