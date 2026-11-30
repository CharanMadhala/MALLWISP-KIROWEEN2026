import { cpus } from 'node:os';

import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { planRoute } from './plan-route';
import { buildGridData } from './test-support/grid-graph';
import type { RouteRequest } from './types';

const WARM_UPS = 5;
const RUNS = 30;
const LIMIT_MS = 100;

describe('routing benchmark (generated five-floor graph)', () => {
  it('plans a route with 8 stops in under 100 ms (median)', () => {
    const built = buildGraph(buildGridData({ floors: 5, cols: 20, rows: 20, storesPerFloor: 12, seed: 7 }));
    if (!built.ok) throw new Error('benchmark graph must build');
    const { graph } = built;
    expect(graph.nodes.length).toBe(2000);

    // Eight stores spread over the floors, chosen by a fixed stride so the run is repeatable.
    const stores = graph.placeList.filter((p) => p.kind === 'store');
    const stopIds = Array.from({ length: 8 }, (_, i) => stores[(i * 7 + 3) % stores.length]?.id ?? '');
    expect(new Set(stopIds).size).toBe(8);
    const request: RouteRequest = {
      startNodeId: 'LGF-N0001',
      stopIds,
      preference: 'escalator',
      order: 'optimise',
    };

    for (let i = 0; i < WARM_UPS; i += 1) planRoute(graph, request);
    const times: number[] = [];
    for (let i = 0; i < RUNS; i += 1) {
      const t0 = performance.now();
      const result = planRoute(graph, request);
      times.push(performance.now() - t0);
      expect(result.ok).toBe(true);
    }

    times.sort((a, b) => a - b);
    const median = ((times[RUNS / 2 - 1] ?? 0) + (times[RUNS / 2] ?? 0)) / 2;
    const max = times[RUNS - 1] ?? 0;
    console.info(
      `BENCHMARK planRoute 8 stops, ${graph.nodes.length} nodes: median ${median.toFixed(2)} ms, max ${max.toFixed(2)} ms, ` +
        `runs ${RUNS} (after ${WARM_UPS} warm-ups), node ${process.version}, cpu ${cpus()[0]?.model ?? 'unknown'}`,
    );
    expect(median).toBeLessThan(LIMIT_MS);
  });
});
