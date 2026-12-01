import { describe, expect, it } from 'vitest';

import type { GraphFile, Layout } from '../../data/schemas/index.ts';
import type { RawDataset } from '../lib/dataset-io.ts';
import { clone, fixture, loadReal, real } from '../test-support/dataset.ts';
import { checkDataset, checkGraph, checkLayout, type Issue } from './checks.ts';

const data = real();
const options = { fixtureExists: (): boolean => true };
const run = (raw: RawDataset): Issue[] => checkDataset(raw, options).issues;
const codes = (issues: Issue[]): string[] => issues.filter((i) => i.level === 'error').map((i) => i.code);

/** Deep copy of the real files that a test may break. */
function copyRaw(): RawDataset {
  const raw = loadReal();
  return clone(raw);
}
const asRecord = (value: unknown): Record<string, unknown> => value as Record<string, unknown>;

describe('the real dataset', () => {
  it('has no errors', () => {
    const { issues, summary } = checkDataset(loadReal(), options);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(summary.stores + summary.kiosks).toBeGreaterThanOrEqual(60);
    expect(summary.stores + summary.kiosks).toBeLessThanOrEqual(70);
    expect(summary.products).toBeGreaterThanOrEqual(150);
    expect(summary.products).toBeLessThanOrEqual(250);
  });

  it('reports the roster and catalogue as awaiting owner approval', () => {
    const notes = run(loadReal()).filter((i) => i.code === 'awaiting_approval');
    expect(notes.map((n) => n.where).sort()).toEqual(['products.json', 'stores.json']);
  });
});

describe('each check fails when its rule is broken', () => {
  it('missing file', () => {
    const raw = copyRaw();
    raw.products = undefined;
    expect(codes(run(raw))).toContain('missing_file');
  });

  it('schema violation (bad store id)', () => {
    const raw = copyRaw();
    const stores = asRecord(raw.stores).stores as { id: string }[];
    const first = stores[0];
    if (first !== undefined) first.id = 'STORE-1';
    expect(codes(run(raw))).toContain('schema');
  });

  it('duplicate store id', () => {
    const raw = copyRaw();
    const stores = asRecord(raw.stores).stores as { id: string }[];
    const [a, b] = stores;
    if (a !== undefined && b !== undefined) b.id = a.id;
    expect(codes(run(raw))).toContain('duplicate_id');
  });

  it('overlapping stores', () => {
    const raw = copyRaw();
    const layout = raw.layouts.FF as Layout;
    const [a, b] = layout.units;
    if (a !== undefined && b !== undefined) b.rect = { ...a.rect };
    expect(codes(run(raw))).toContain('overlap');
  });

  it('entrance that does not touch a corridor', () => {
    const raw = copyRaw();
    const layout = raw.layouts.SF as Layout;
    const u = layout.units[0];
    if (u !== undefined) u.entrance = { x: u.rect.x + 1, y: u.rect.y + u.rect.h / 2 };
    expect(codes(run(raw))).toEqual(expect.arrayContaining(['entrance_off_store']));
  });

  it('store over a corridor', () => {
    const raw = copyRaw();
    const layout = raw.layouts.LGF as Layout;
    const u = layout.units[0];
    if (u !== undefined) u.rect = { x: 10, y: 19, w: 20, h: 6 };
    expect(codes(run(raw))).toContain('overlap_corridor');
  });

  it('hand edit to a generated file', () => {
    const raw = copyRaw();
    const graph = raw.graph as GraphFile;
    const edge = graph.edges[3];
    if (edge !== undefined) edge.lengthM += 1;
    const found = codes(run(raw));
    expect(found).toContain('stale_generated');
    expect(found).toContain('length_mismatch');
  });

  it('removed edge breaks connectivity', () => {
    const raw = copyRaw();
    const graph = raw.graph as GraphFile;
    graph.edges = graph.edges.filter((e) => !(e.corridorId?.startsWith('CR-TF-') ?? false) || e.corridorId !== 'CR-TF-03');
    const found = codes(run(raw));
    expect(found.some((c) => c === 'disconnected' || c === 'isolated_node')).toBe(true);
  });

  it('connector that skips a floor', () => {
    const raw = copyRaw();
    const graph = raw.graph as GraphFile;
    const lgf = graph.nodes.find((n) => n.floor === 'LGF' && n.kind === 'CONNECTOR');
    const sf = graph.nodes.find((n) => n.floor === 'SF' && n.kind === 'CONNECTOR' && n.x === lgf?.x && n.y === lgf?.y);
    const first = graph.connectors[0];
    if (first !== undefined && lgf !== undefined && sf !== undefined) {
      first.from = lgf.id;
      first.to = sf.id;
    }
    expect(codes(run(raw))).toContain('connector_floor_gap');
  });

  it('a route to a fire stair', () => {
    const raw = copyRaw();
    const graph = raw.graph as GraphFile;
    const fire = graph.nodes.find((n) => n.kind === 'FIRE');
    const other = graph.nodes.find((n) => n.floor === fire?.floor && n.kind === 'CORRIDOR');
    if (fire !== undefined && other !== undefined) {
      const [from, to] = [fire.id, other.id].sort() as [string, string];
      graph.edges.push({ id: `E-${from}-${to}`, from, to, lengthM: Math.round(Math.hypot(fire.x - other.x, fire.y - other.y) * 100) / 100 });
    }
    expect(codes(run(raw))).toContain('fire_routable');
  });

  it('store with no place in the graph', () => {
    const raw = copyRaw();
    const graph = raw.graph as GraphFile;
    graph.places = graph.places.filter((p) => p.id !== 'ST-FF-001');
    expect(codes(run(raw))).toContain('store_no_place');
  });

  it('product with an unknown attribute value', () => {
    const raw = copyRaw();
    const products = asRecord(raw.products).products as { attributes: Record<string, string> }[];
    const p = products[0];
    if (p !== undefined) p.attributes.colour = 'plaid';
    expect(codes(run(raw))).toContain('unknown_attribute_value');
  });

  it('product with an unknown store or category', () => {
    const raw = copyRaw();
    const products = asRecord(raw.products).products as { storeId: string; category: string }[];
    const [a, b] = products;
    if (a !== undefined) a.storeId = 'ST-FF-099';
    if (b !== undefined) b.category = 'jewellery.rings';
    const found = codes(run(raw));
    expect(found).toContain('dangling_reference');
    expect(found).toContain('unknown_category');
  });

  it('missing required category in the taxonomy', () => {
    const raw = copyRaw();
    const cats = asRecord(raw.categories).categories as { id: string }[];
    asRecord(raw.categories).categories = cats.filter((c) => c.id !== 'gifts.birthday');
    expect(codes(run(raw))).toContain('taxonomy_missing');
  });

  it('scenario that points at an unknown landmark', () => {
    const raw = copyRaw();
    const scenarios = asRecord(raw.scenarios).scenarios as { startLandmarkId?: string }[];
    const s = scenarios.find((x) => x.startLandmarkId !== undefined);
    if (s !== undefined) s.startLandmarkId = 'LM-LGF-P-A1';
    expect(codes(run(raw))).toContain('scenario_reference');
  });

  it('missing scenario kind', () => {
    const raw = copyRaw();
    const scenarios = asRecord(raw.scenarios).scenarios as { kind: string }[];
    asRecord(raw.scenarios).scenarios = scenarios.filter((s) => s.kind !== 'unsupported-request');
    expect(codes(run(raw))).toContain('scenario_coverage');
  });

  it('demo coverage: no Adidas running shoes under 4,000 rupees', () => {
    const raw = copyRaw();
    const products = asRecord(raw.products).products as { brand: string; category: string; priceInr: number }[];
    for (const p of products) if (p.brand === 'Adidas' && p.category === 'footwear.running-shoes') p.priceInr = 9000;
    expect(codes(run(raw))).toContain('coverage');
  });

  it('JSON schema file out of date', () => {
    const raw = copyRaw();
    raw.schemaText.stores = '{}';
    expect(codes(run(raw))).toContain('schema_file_stale');
  });

  it('pillar off the grid', () => {
    const raw = copyRaw();
    const layout = raw.layouts.UGF as Layout;
    const p = layout.pillars[0];
    if (p !== undefined) p.at = { x: p.at.x + 1, y: p.at.y };
    expect(codes(run(raw))).toContain('pillar_off_grid');
  });
});

describe('fixtures', () => {
  it('the valid layout fixture passes', () => {
    const issues = checkLayout(fixture<Layout>('valid/layout-mini.json'), data.floors);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
  });

  it('the valid routing graph fixture passes', () => {
    expect(checkGraph(fixture<GraphFile>('valid/routing-mini.graph.json'))).toEqual([]);
  });

  it.each([
    ['layout-overlapping-stores.json', 'overlap'],
    ['layout-entrance-off-corridor.json', 'entrance_off_store'],
    ['layout-store-not-touching-corridor.json', 'entrance_not_on_corridor'],
    ['layout-missing-fire-stairs.json', 'fire_stairs'],
  ])('invalid layout %s fails with %s', (name, code) => {
    const issues = checkLayout(fixture<Layout>(`invalid/${name}`), data.floors);
    expect(codes(issues)).toContain(code);
  });

  it.each([
    ['graph-length-mismatch.graph.json', 'length_mismatch'],
    ['routing-disconnected.graph.json', 'disconnected'],
    ['routing-dangling-edge.graph.json', 'dangling_reference'],
    ['routing-fire-edge.graph.json', 'fire_routable'],
    ['routing-zero-length.graph.json', 'invalid_length'],
    ['routing-connector-skips-floor.graph.json', 'connector_floor_gap'],
  ])('invalid graph %s fails with %s', (name, code) => {
    expect(codes(checkGraph(fixture<GraphFile>(`invalid/${name}`)))).toContain(code);
  });
});
