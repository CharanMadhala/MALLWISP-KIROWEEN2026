import { describe, expect, it } from 'vitest';

import type { FloorsFile, Layout, StoresFile } from '../../data/schemas/index.ts';
import { formatJson } from '../lib/json-format.ts';
import { clone, fixture, real } from '../test-support/dataset.ts';
import { generateGraph } from './generate.ts';

const data = real();
const input = { floors: data.floors, layouts: data.layouts, stores: data.stores };

describe('generateGraph on the real layouts', () => {
  const out = generateGraph(input);

  it('reproduces the committed files byte for byte (no hand edits, idempotent)', () => {
    expect(formatJson(out.graph)).toBe(formatJson(data.graph));
    expect(formatJson(out.landmarks)).toBe(formatJson(data.landmarks));
  });

  it('is deterministic across runs', () => {
    expect(formatJson(generateGraph(clone(input)).graph)).toBe(formatJson(out.graph));
  });

  it('computes edge lengths from coordinates', () => {
    const nodes = new Map(out.graph.nodes.map((n) => [n.id, n]));
    for (const e of out.graph.edges) {
      const a = nodes.get(e.from);
      const b = nodes.get(e.to);
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      if (a !== undefined && b !== undefined) expect(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - e.lengthM)).toBeLessThan(0.011);
    }
  });

  it('gives fire stairs and fire exits no edges and no connectors', () => {
    const fire = new Set(out.graph.nodes.filter((n) => n.kind === 'FIRE').map((n) => n.id));
    expect(fire.size).toBe(30);
    for (const e of out.graph.edges) {
      expect(fire.has(e.from)).toBe(false);
      expect(fire.has(e.to)).toBe(false);
    }
    for (const c of out.graph.connectors) {
      expect(fire.has(c.from)).toBe(false);
      expect(fire.has(c.to)).toBe(false);
    }
    const fireLandmarks = out.landmarks.landmarks.filter((l) => l.type === 'FSTAIR' || l.type === 'EXIT');
    expect(fireLandmarks).toHaveLength(30);
    expect(fireLandmarks.every((l) => !l.routable)).toBe(true);
  });

  it('creates an up and a down connector for every shaft between adjacent floors', () => {
    const byType = (t: string): number => out.graph.connectors.filter((c) => c.type === t).length;
    // 4 lifts, 2 escalator banks, 2 staircases, 4 floor pairs, 2 directions.
    expect(byType('LIFT')).toBe(4 * 4 * 2);
    expect(byType('ESC')).toBe(2 * 4 * 2);
    expect(byType('STAIR')).toBe(2 * 4 * 2);
  });

  it('puts one place on every store and kiosk, with an entrance node', () => {
    const nodes = new Map(out.graph.nodes.map((n) => [n.id, n]));
    for (const s of data.stores.stores) {
      const place = out.graph.places.find((p) => p.id === s.id);
      expect(place?.name).toBe(s.name);
      expect(nodes.get(place?.nodeId ?? '')?.kind).toBe('ENTRANCE');
    }
  });

  it('joins pillar B12 on LGF to a walkable node', () => {
    const b12 = out.landmarks.landmarks.find((l) => l.id === 'LM-LGF-P-B12');
    expect(b12?.floor).toBe('LGF');
    const node = out.graph.nodes.find((n) => n.id === b12?.nodeId);
    expect(node?.kind).toBe('CORRIDOR');
    expect(Math.hypot((node?.x ?? 0) - (b12?.x ?? 0), (node?.y ?? 0) - (b12?.y ?? 0))).toBeLessThan(8);
  });
});

describe('generateGraph on a small layout', () => {
  const mini = fixture<Layout>('valid/layout-mini.json');
  const floors = { ...data.floors, floors: data.floors.floors.slice(0, 1) } as FloorsFile;
  const stores = {
    ...data.stores,
    stores: [
      { id: 'ST-LGF-001', kind: 'store', name: 'North Shop', floor: 'LGF', categoryGroup: 'fashion', description: 'x', keywords: [], provenance: 'created-demo' },
      { id: 'ST-LGF-002', kind: 'store', name: 'South Shop', floor: 'LGF', categoryGroup: 'fashion', description: 'x', keywords: [], provenance: 'created-demo' },
    ],
  } as StoresFile;

  it('builds a connected walking graph with the entrances and a facility', () => {
    const { graph, landmarks } = generateGraph({ floors, layouts: [mini], stores });
    expect(graph.places.map((p) => p.id)).toEqual(['LM-LGF-WC-01', 'ST-LGF-001', 'ST-LGF-002']);
    expect(graph.places.find((p) => p.id === 'LM-LGF-WC-01')?.facilityType).toBe('washroom');
    expect(graph.connectors).toHaveLength(0);
    expect(landmarks.landmarks.map((l) => l.id)).toContain('LM-LGF-STAIR-01');
    // Node IDs are numbered by position, edge IDs follow the node IDs.
    expect(graph.nodes[0]?.id).toBe('LGF-N001');
    expect(graph.edges.every((e) => e.id === `E-${e.from}-${e.to}`)).toBe(true);
  });

  it('fails clearly when a store is missing from stores.json', () => {
    const missing = { ...stores, stores: stores.stores.slice(0, 1) } as StoresFile;
    expect(() => generateGraph({ floors, layouts: [mini], stores: missing })).toThrow(/ST-LGF-002/);
  });

  it('fails when a feature sits on a corridor centre-line', () => {
    const bad = clone(mini);
    bad.landmarks.push({ id: 'LM-LGF-SEAT-01', type: 'SEAT', name: 'Bad seat', at: { x: 30, y: 20 }, aliases: [], description: 'x', provenance: 'created-demo' });
    expect(() => generateGraph({ floors, layouts: [bad], stores })).toThrow(/collides|centre-line/);
  });
});
