import { describe, expect, it } from 'vitest';

import { buildGraph } from './build-graph';
import { loadFixtureData, miniData } from './test-support/fixtures';
import type { GraphData } from './types';

function errorCodes(data: GraphData): string[] {
  const result = buildGraph(data);
  return result.ok ? [] : result.errors.map((e) => e.code);
}

describe('buildGraph on the valid fixture', () => {
  it('builds and indexes the three-floor graph', () => {
    const result = buildGraph(miniData());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { graph } = result;
    expect(graph.nodes).toHaveLength(51);
    expect(graph.floors.size).toBe(3);
    expect(graph.placeList.length).toBe(graph.places.size);
  });

  it('sorts nodes by ID so the index is the rank', () => {
    const result = buildGraph(miniData());
    if (!result.ok) throw new Error('fixture must build');
    const ids = result.graph.nodes.map((n) => n.id);
    expect(ids).toEqual([...ids].sort());
    expect(result.graph.nodeIndex.get('FF-N001')).toBe(ids.indexOf('FF-N001'));
  });

  it('sorts adjacency by neighbour rank then arc ID, with walking arcs in both directions', () => {
    const result = buildGraph(miniData());
    if (!result.ok) throw new Error('fixture must build');
    const { graph } = result;
    const i = graph.nodeIndex.get('UGF-N001') ?? -1;
    const arcs = graph.arcs[i] ?? [];
    const targets = arcs.map((a) => graph.nodes[a.to]?.id);
    // UGF-N001 walks to N005, N009 and N016 (sorted), and no connector leaves it.
    expect(targets).toEqual(['UGF-N005', 'UGF-N009', 'UGF-N016']);
    const back = graph.arcs[graph.nodeIndex.get('UGF-N005') ?? -1] ?? [];
    expect(back.some((a) => graph.nodes[a.to]?.id === 'UGF-N001')).toBe(true);
  });

  it('keeps connectors directed and precomputes integer walking time', () => {
    const result = buildGraph(miniData());
    if (!result.ok) throw new Error('fixture must build');
    const { graph } = result;
    const lgfLift = graph.arcs[graph.nodeIndex.get('LGF-N009') ?? -1] ?? [];
    const kinds = lgfLift.map((a) => a.kind);
    // One walking edge to LGF-N001 and one lift up to UGF; no lift down from the lowest floor.
    expect(kinds.filter((k) => k === 'LIFT')).toHaveLength(1);
    const walk = lgfLift.find((a) => a.kind === 'WALK');
    // 5 m at 1.2 m/s = 4.1666... s, rounded to 4167 ms.
    expect(walk?.walkTimeMs).toBe(4167);
  });

  it('indexes facilities by type, sorted by place ID', () => {
    const result = buildGraph(miniData());
    if (!result.ok) throw new Error('fixture must build');
    const washrooms = result.graph.placesByFacilityType.get('washroom')?.map((p) => p.id);
    expect(washrooms).toEqual(['LM-FF-WC-01', 'LM-UGF-WC-01', 'LM-UGF-WC-02']);
  });

  it('keeps the fire node without any arc', () => {
    const result = buildGraph(miniData());
    if (!result.ok) throw new Error('fixture must build');
    const { graph } = result;
    const fire = graph.nodes.filter((n) => n.kind === 'FIRE');
    expect(fire.length).toBe(3);
    for (const node of fire) {
      expect(graph.arcs[graph.nodeIndex.get(node.id) ?? -1]).toEqual([]);
    }
  });
});

describe('buildGraph on invalid fixtures', () => {
  it('rejects a dangling edge', () => {
    expect(errorCodes(loadFixtureData('invalid', 'routing-dangling-edge'))).toEqual(['dangling_reference']);
  });

  it('rejects a zero-length edge', () => {
    expect(errorCodes(loadFixtureData('invalid', 'routing-zero-length'))).toEqual(['invalid_length']);
  });

  it('rejects a connector that skips a floor', () => {
    expect(errorCodes(loadFixtureData('invalid', 'routing-connector-skips-floor'))).toEqual(['connector_floor_gap']);
  });

  it('rejects an edge that touches a fire node', () => {
    expect(errorCodes(loadFixtureData('invalid', 'routing-fire-edge'))).toEqual(['fire_node_routable']);
  });

  it('accepts the disconnected sample, which is a routing case and not a data error', () => {
    expect(errorCodes(loadFixtureData('invalid', 'routing-disconnected'))).toEqual([]);
  });
});

describe('buildGraph checks on edited data', () => {
  it('rejects negative, NaN and infinite lengths', () => {
    for (const lengthM of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const data = miniData();
      const edge = data.edges[0];
      if (edge === undefined) throw new Error('fixture has edges');
      edge.lengthM = lengthM;
      expect(errorCodes(data)).toEqual(['invalid_length']);
    }
  });

  it('rejects a connector that touches a fire node', () => {
    const data = miniData();
    data.connectors.push({ id: 'CN-STAIR-99', type: 'STAIR', from: 'LGF-N012', to: 'UGF-N011' });
    expect(errorCodes(data)).toEqual(['fire_node_routable']);
  });

  it('rejects an unknown connector type', () => {
    const data = miniData();
    data.connectors.push({ id: 'CN-X-01', type: 'ROPE' as 'LIFT', from: 'LGF-N009', to: 'UGF-N009' });
    expect(errorCodes(data)).toEqual(['invalid_connector_type']);
  });

  it('rejects a connector on the same floor', () => {
    const data = miniData();
    data.connectors.push({ id: 'CN-LIFT-99', type: 'LIFT', from: 'LGF-N009', to: 'LGF-N010' });
    expect(errorCodes(data)).toEqual(['connector_floor_gap']);
  });

  it('rejects duplicate IDs, unknown floors and a place on a missing node', () => {
    const data = miniData();
    const node = data.nodes[0];
    if (node === undefined) throw new Error('fixture has nodes');
    data.nodes.push({ ...node });
    data.nodes.push({ id: 'XX-N001', floor: 'XX', x: 0, y: 0, kind: 'CORRIDOR' });
    data.places.push({ id: 'ST-LGF-099', name: 'Ghost', kind: 'store', floor: 'LGF', x: 0, y: 0, nodeId: 'LGF-N099' });
    expect(errorCodes(data).sort()).toEqual(['dangling_reference', 'duplicate_id', 'unknown_floor']);
  });

  it('reports every problem, not only the first', () => {
    const data = miniData();
    const [first, second] = data.edges;
    if (first === undefined || second === undefined) throw new Error('fixture has edges');
    first.lengthM = 0;
    second.to = 'LGF-N999';
    expect(errorCodes(data).sort()).toEqual(['dangling_reference', 'invalid_length']);
  });

  it('rejects a non-finite coordinate', () => {
    const data = miniData();
    const node = data.nodes[0];
    if (node === undefined) throw new Error('fixture has nodes');
    node.x = Number.NaN;
    expect(errorCodes(data)).toEqual(['invalid_coordinate']);
  });
});
