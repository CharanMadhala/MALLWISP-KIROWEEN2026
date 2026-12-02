import { describe, expect, it } from 'vitest';

import type { GraphData } from '../../../domain/routing';
import { applyTestPatch } from './test-seam';

const graph = { connectors: [{ id: 'CN-ESC-01' }], nodes: [] } as unknown as GraphData;

describe('test seam', () => {
  it('no-connectors removes every connector and leaves the rest', () => {
    const patched = applyTestPatch(graph, 'no-connectors');
    expect(patched.connectors).toEqual([]);
    expect(patched.nodes).toBe(graph.nodes);
    expect(graph.connectors).toHaveLength(1);
  });

  it('ignores no request and unknown names', () => {
    expect(applyTestPatch(graph, undefined)).toBe(graph);
    expect(applyTestPatch(graph, 'toString')).toBe(graph);
    expect(applyTestPatch(graph, 'anything')).toBe(graph);
  });
});
