// Pure dataset checks (mall-data.md sections 6B and 11, dataset-engineering.md section 7).
// No file access: callers load the files. Every check reports typed issues instead of throwing.
import type { ZodType } from 'zod';

import {
  FLOOR_IDS,
  ID_PATTERNS,
  PRODUCT_CODE_BY_CATEGORY,
  SCENARIO_KINDS,
  SCHEMA_REGISTRY,
  type FloorsFile,
  type GraphFile,
  type LandmarksFile,
  type Layout,
  type Mall,
  type ProductsFile,
  type ScenariosFile,
  type StoresFile,
  type Taxonomy,
} from '../../data/schemas/index.ts';
import { generateGraph } from '../generate-graph/generate.ts';
import { formatJson } from '../lib/json-format.ts';
import { jsonSchemaTexts } from '../lib/json-schemas.ts';
import type { RawDataset } from '../lib/dataset-io.ts';

export type Level = 'error' | 'warning' | 'info';

export interface Issue {
  level: Level;
  code: string;
  where: string;
  message: string;
}

export interface Summary {
  stores: number;
  kiosks: number;
  products: number;
  categories: number;
  nodes: number;
  edges: number;
  connectors: number;
  places: number;
  landmarks: number;
  pillars: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const EPS = 1e-6;
const LENGTH_TOLERANCE_M = 0.011;
const WALKING_EDGE_MIN_M = 0;

const err = (code: string, where: string, message: string): Issue => ({ level: 'error', code, where, message });

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
}
const inClosed = (x: number, y: number, r: Rect): boolean => x >= r.x - EPS && x <= r.x + r.w + EPS && y >= r.y - EPS && y <= r.y + r.h + EPS;
const inOpen = (x: number, y: number, r: Rect): boolean => x > r.x + EPS && x < r.x + r.w - EPS && y > r.y + EPS && y < r.y + r.h - EPS;
const onBoundary = (x: number, y: number, r: Rect): boolean =>
  inClosed(x, y, r) && !inOpen(x, y, r);

// ---------------------------------------------------------------------------------------------
// Schema parsing
// ---------------------------------------------------------------------------------------------

export interface Parsed {
  mall?: Mall;
  floors?: FloorsFile;
  layouts: Partial<Record<string, Layout>>;
  stores?: StoresFile;
  categories?: Taxonomy;
  products?: ProductsFile;
  landmarks?: LandmarksFile;
  graph?: GraphFile;
  scenarios?: ScenariosFile;
}

function parseWith<T>(schema: ZodType<T>, value: unknown, where: string, issues: Issue[]): T | undefined {
  if (value === undefined) {
    issues.push(err('missing_file', where, `${where} is missing`));
    return undefined;
  }
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  for (const issue of result.error.issues.slice(0, 12)) {
    issues.push(err('schema', where, `${issue.path.join('.') || '(root)'}: ${issue.message}`));
  }
  if (result.error.issues.length > 12) issues.push(err('schema', where, `${result.error.issues.length - 12} more schema problems`));
  return undefined;
}

export function parseDataset(raw: RawDataset, issues: Issue[]): Parsed {
  const layouts: Partial<Record<string, Layout>> = {};
  for (const [floor, value] of Object.entries(raw.layouts)) {
    const layout = parseWith(SCHEMA_REGISTRY.layout, value, `layout/${floor}.json`, issues);
    if (layout !== undefined) layouts[floor] = layout;
  }
  return {
    mall: parseWith(SCHEMA_REGISTRY.mall, raw.mall, 'mall.json', issues),
    floors: parseWith(SCHEMA_REGISTRY.floors, raw.floors, 'floors.json', issues),
    layouts,
    stores: parseWith(SCHEMA_REGISTRY.stores, raw.stores, 'stores.json', issues),
    categories: parseWith(SCHEMA_REGISTRY.categories, raw.categories, 'categories.json', issues),
    products: parseWith(SCHEMA_REGISTRY.products, raw.products, 'products.json', issues),
    landmarks: parseWith(SCHEMA_REGISTRY.landmarks, raw.landmarks, 'landmarks.json', issues),
    graph: parseWith(SCHEMA_REGISTRY.graph, raw.graph, 'graph.json', issues),
    scenarios: parseWith(SCHEMA_REGISTRY.scenarios, raw.scenarios, 'scenarios.json', issues),
  };
}

// ---------------------------------------------------------------------------------------------
// Layout geometry
// ---------------------------------------------------------------------------------------------

function corridorRects(layout: Layout, issues: Issue[]): Rect[] {
  const rects: Rect[] = [];
  for (const c of layout.corridors) {
    const hw = c.widthM / 2;
    for (let i = 1; i < c.points.length; i++) {
      const a = c.points[i - 1];
      const b = c.points[i];
      if (a === undefined || b === undefined) continue;
      if (Math.abs(a[0] - b[0]) > EPS && Math.abs(a[1] - b[1]) > EPS) {
        issues.push(err('corridor_diagonal', c.id, `Corridor ${c.id} has a diagonal segment; only axis-aligned segments are supported`));
        continue;
      }
      const x0 = Math.min(a[0], b[0]) - hw;
      const y0 = Math.min(a[1], b[1]) - hw;
      rects.push({ x: x0, y: y0, w: Math.max(a[0], b[0]) + hw - x0, h: Math.max(a[1], b[1]) + hw - y0 });
    }
  }
  return rects;
}

interface Solid {
  id: string;
  rect: Rect;
}

function solidsOf(layout: Layout): Solid[] {
  return [
    ...layout.units.map((u) => ({ id: u.id, rect: u.rect })),
    ...layout.voids.map((v) => ({ id: v.id, rect: v.rect })),
    ...layout.gardens.map((g) => ({ id: g.id, rect: g.rect })),
    ...layout.fireCores.map((f) => ({ id: f.id, rect: f.rect })),
    ...layout.landmarks.flatMap((l) => (l.rect === undefined ? [] : [{ id: l.id, rect: l.rect }])),
  ];
}

export function checkLayout(layout: Layout, floors: FloorsFile): Issue[] {
  const issues: Issue[] = [];
  const where = `layout/${layout.floor}.json`;
  const extent: Rect = { x: 0, y: 0, w: floors.extent.widthM, h: floors.extent.depthM };
  const walk = corridorRects(layout, issues);
  const solids = solidsOf(layout);

  const ids = new Set<string>();
  const unique = (id: string): void => {
    if (ids.has(id)) issues.push(err('duplicate_id', where, `Duplicate id ${id} in the layout`));
    ids.add(id);
  };
  for (const c of layout.corridors) unique(c.id);
  for (const s of solids) unique(s.id);
  for (const l of layout.landmarks) if (l.rect === undefined) unique(l.id);

  const floorOf = (id: string): string | undefined => /-(LGF|UGF|FF|SF|TF)-/.exec(id)?.[1];
  for (const id of ids) {
    const f = floorOf(id);
    if (f !== undefined && f !== layout.floor) issues.push(err('wrong_floor_id', where, `${id} does not belong to floor ${layout.floor}`));
  }

  for (const s of solids) {
    if (!inClosed(s.rect.x, s.rect.y, extent) || !inClosed(s.rect.x + s.rect.w, s.rect.y + s.rect.h, extent)) {
      issues.push(err('outside_extent', s.id, `${s.id} extends outside the ${floors.extent.widthM} x ${floors.extent.depthM} m floor`));
    }
  }
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i];
    if (a === undefined) continue;
    for (let j = i + 1; j < solids.length; j++) {
      const b = solids[j];
      if (b !== undefined && overlaps(a.rect, b.rect)) issues.push(err('overlap', `${a.id}/${b.id}`, `${a.id} overlaps ${b.id} on ${layout.floor}`));
    }
    if (walk.some((w) => overlaps(a.rect, w))) issues.push(err('overlap_corridor', a.id, `${a.id} overlaps a corridor on ${layout.floor}`));
  }

  for (const u of layout.units) {
    if (!onBoundary(u.entrance.x, u.entrance.y, u.rect)) {
      issues.push(err('entrance_off_store', u.id, `Entrance of ${u.id} is not on the edge of its rectangle`));
    }
    if (!walk.some((w) => inClosed(u.entrance.x, u.entrance.y, w))) {
      issues.push(err('entrance_not_on_corridor', u.id, `Entrance of ${u.id} does not touch a corridor`));
    }
  }

  const pointTypes = new Set(['WC', 'SEAT', 'FOOD', 'ENT', 'EXIT']);
  for (const l of layout.landmarks) {
    if (l.rect !== undefined && !inClosed(l.at.x, l.at.y, l.rect)) issues.push(err('landmark_off_rect', l.id, `${l.id} position is outside its rectangle`));
    if (pointTypes.has(l.type)) {
      const hit = solids.find((s) => inOpen(l.at.x, l.at.y, s.rect));
      if (hit !== undefined) issues.push(err('landmark_in_solid', l.id, `${l.id} lies inside ${hit.id}`));
    }
    if (!inClosed(l.at.x, l.at.y, extent)) issues.push(err('outside_extent', l.id, `${l.id} lies outside the floor`));
    if (l.type === 'FSTAIR' && !layout.fireCores.some((f) => inClosed(l.at.x, l.at.y, f.rect))) {
      issues.push(err('fstair_outside_core', l.id, `${l.id} is not inside a fire core`));
    }
  }
  const count = (type: string): number => layout.landmarks.filter((l) => l.type === type).length;
  if (count('FSTAIR') !== 4 || layout.fireCores.length !== 4) {
    issues.push(err('fire_stairs', where, 'Each floor needs four fire cores with four FSTAIR landmarks'));
  }
  if (count('EXIT') < 1) issues.push(err('fire_exits', where, 'Each floor needs at least one fire exit landmark'));
  if (count('STAIR') < 1 || count('STAIR') > 2) issues.push(err('public_stairs', where, 'Each floor needs one or two public staircases'));

  // Pillars: on the grid, unique, not inside anything solid.
  const grid = floors.pillarGrid;
  const seen = new Set<string>();
  for (const p of layout.pillars) {
    const label = `${p.col}${p.row}`;
    const ci = grid.columns.indexOf(p.col);
    const ex = grid.originX + grid.spacingX * ci;
    const ey = grid.originY + grid.spacingY * (p.row - 1);
    if (ci < 0 || Math.abs(p.at.x - ex) > EPS || Math.abs(p.at.y - ey) > EPS) {
      issues.push(err('pillar_off_grid', `LM-${layout.floor}-P-${label}`, `Pillar ${label} is not on the grid position`));
    }
    if (seen.has(label)) issues.push(err('duplicate_id', where, `Pillar ${label} appears twice`));
    seen.add(label);
    const hit = solids.find((s) => inClosed(p.at.x, p.at.y, s.rect));
    if (hit !== undefined) issues.push(err('pillar_in_solid', `LM-${layout.floor}-P-${label}`, `Pillar ${label} lies inside ${hit.id}`));
  }
  return issues;
}

// ---------------------------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------------------------

export function checkGraph(graph: GraphFile, extent?: { widthM: number; depthM: number }): Issue[] {
  const issues: Issue[] = [];
  const nodes = new Map<string, GraphFile['nodes'][number]>();
  const floorOrder = new Map(graph.floors.map((f) => [f.id as string, f.order]));
  const dup = (kind: string, id: string): void => {
    issues.push(err('duplicate_id', id, `Duplicate ${kind} id ${id}`));
  };
  for (const n of graph.nodes) {
    if (nodes.has(n.id)) dup('node', n.id);
    nodes.set(n.id, n);
    if (!n.id.startsWith(`${n.floor}-`)) issues.push(err('node_floor', n.id, `Node ${n.id} id does not match floor ${n.floor}`));
    if (!floorOrder.has(n.floor)) issues.push(err('unknown_floor', n.id, `Node ${n.id} uses unknown floor ${n.floor}`));
    if (extent !== undefined && (n.x < 0 || n.y < 0 || n.x > extent.widthM || n.y > extent.depthM)) {
      issues.push(err('outside_extent', n.id, `Node ${n.id} lies outside the floor`));
    }
  }

  const degree = new Map<string, number>();
  const edgeIds = new Set<string>();
  for (const e of graph.edges) {
    if (edgeIds.has(e.id)) dup('edge', e.id);
    edgeIds.add(e.id);
    const a = nodes.get(e.from);
    const b = nodes.get(e.to);
    if (a === undefined || b === undefined) {
      issues.push(err('dangling_reference', e.id, `Edge ${e.id} references a node that does not exist`));
      continue;
    }
    if (e.id !== `E-${e.from}-${e.to}`) issues.push(err('edge_id', e.id, `Edge id ${e.id} does not match its nodes`));
    if (a.floor !== b.floor) issues.push(err('edge_across_floors', e.id, `Edge ${e.id} joins two floors; use a connector`));
    if (a.kind === 'FIRE' || b.kind === 'FIRE') issues.push(err('fire_routable', e.id, `Edge ${e.id} touches a fire node`));
    if (!(e.lengthM > WALKING_EDGE_MIN_M)) issues.push(err('invalid_length', e.id, `Edge ${e.id} needs a length above 0`));
    const expected = Math.hypot(a.x - b.x, a.y - b.y);
    if (Math.abs(expected - e.lengthM) > LENGTH_TOLERANCE_M) {
      issues.push(err('length_mismatch', e.id, `Edge ${e.id} length ${e.lengthM} does not match its coordinates (${expected.toFixed(2)})`));
    }
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
  }

  const connectorIds = new Set<string>();
  for (const c of graph.connectors) {
    if (connectorIds.has(c.id)) dup('connector', c.id);
    connectorIds.add(c.id);
    const a = nodes.get(c.from);
    const b = nodes.get(c.to);
    if (a === undefined || b === undefined) {
      issues.push(err('dangling_reference', c.id, `Connector ${c.id} references a node that does not exist`));
      continue;
    }
    if (a.kind === 'FIRE' || b.kind === 'FIRE') issues.push(err('fire_routable', c.id, `Connector ${c.id} touches a fire node`));
    const oa = floorOrder.get(a.floor);
    const ob = floorOrder.get(b.floor);
    if (oa === undefined || ob === undefined || Math.abs(oa - ob) !== 1) {
      issues.push(err('connector_floor_gap', c.id, `Connector ${c.id} must join adjacent floors`));
    }
    if (Math.abs(a.x - b.x) > EPS || Math.abs(a.y - b.y) > EPS) {
      issues.push(err('connector_position', c.id, `Connector ${c.id} ends are not at the same plan position`));
    }
    degree.set(c.from, (degree.get(c.from) ?? 0) + 1);
    degree.set(c.to, (degree.get(c.to) ?? 0) + 1);
  }

  for (const n of graph.nodes) {
    if (n.kind === 'FIRE' && (degree.get(n.id) ?? 0) > 0) issues.push(err('fire_routable', n.id, `Fire node ${n.id} has a route`));
    if (n.kind !== 'FIRE' && (degree.get(n.id) ?? 0) === 0) issues.push(err('isolated_node', n.id, `Node ${n.id} has no edges`));
  }

  // Strong connectivity over walkable nodes (walking edges both ways, connectors as listed).
  const walkable = graph.nodes.filter((n) => n.kind !== 'FIRE').map((n) => n.id);
  const first = walkable[0];
  if (first !== undefined) {
    const fwd = new Map<string, string[]>();
    const rev = new Map<string, string[]>();
    const link = (from: string, to: string): void => {
      fwd.set(from, [...(fwd.get(from) ?? []), to]);
      rev.set(to, [...(rev.get(to) ?? []), from]);
    };
    for (const e of graph.edges) {
      link(e.from, e.to);
      link(e.to, e.from);
    }
    for (const c of graph.connectors) link(c.from, c.to);
    const reach = (adj: Map<string, string[]>): Set<string> => {
      const seen = new Set<string>([first]);
      const stack = [first];
      while (stack.length > 0) {
        const cur = stack.pop();
        if (cur === undefined) break;
        for (const next of adj.get(cur) ?? []) {
          if (!seen.has(next)) {
            seen.add(next);
            stack.push(next);
          }
        }
      }
      return seen;
    };
    const forward = reach(fwd);
    const backward = reach(rev);
    const bad = walkable.filter((id) => !forward.has(id) || !backward.has(id));
    if (bad.length > 0) {
      issues.push(err('disconnected', bad[0] ?? 'graph', `${bad.length} walkable node(s) are not mutually reachable, for example ${bad.slice(0, 3).join(', ')}`));
    }
  }

  const placeIds = new Set<string>();
  for (const p of graph.places) {
    if (placeIds.has(p.id)) dup('place', p.id);
    placeIds.add(p.id);
    const node = nodes.get(p.nodeId);
    if (node === undefined) issues.push(err('dangling_reference', p.id, `Place ${p.id} references unknown node ${p.nodeId}`));
    else {
      if (node.floor !== p.floor) issues.push(err('place_floor', p.id, `Place ${p.id} is on a different floor than its node`));
      if (node.kind === 'FIRE') issues.push(err('fire_routable', p.id, `Place ${p.id} points at a fire node`));
    }
  }
  return issues;
}

/** Nodes must lie in walkable space on their floor (needs the layouts). */
export function checkNodesWalkable(graph: GraphFile, layouts: Partial<Record<string, Layout>>): Issue[] {
  const issues: Issue[] = [];
  const cache = new Map<string, { walk: Rect[]; solids: Solid[] }>();
  for (const [floor, layout] of Object.entries(layouts)) {
    if (layout === undefined) continue;
    cache.set(floor, { walk: corridorRects(layout, []), solids: solidsOf(layout) });
  }
  for (const n of graph.nodes) {
    const geo = cache.get(n.floor);
    if (geo === undefined || n.kind === 'FIRE') continue;
    const solid = geo.solids.find((s) => !s.id.startsWith('LM-') && inOpen(n.x, n.y, s.rect));
    if (solid !== undefined) issues.push(err('node_in_solid', n.id, `Node ${n.id} lies inside ${solid.id}`));
    if (n.kind === 'CORRIDOR' && !geo.walk.some((w) => inClosed(n.x, n.y, w))) {
      issues.push(err('node_off_corridor', n.id, `Corridor node ${n.id} is not inside a corridor`));
    }
  }
  return issues;
}

// ---------------------------------------------------------------------------------------------
// Stores, landmarks, catalogue, scenarios
// ---------------------------------------------------------------------------------------------

function checkStores(parsed: Required<Pick<Parsed, 'stores' | 'graph'>> & Parsed): Issue[] {
  const issues: Issue[] = [];
  const unitsInLayout = new Map<string, string>();
  for (const [floor, layout] of Object.entries(parsed.layouts)) {
    for (const u of layout?.units ?? []) unitsInLayout.set(u.id, floor);
  }
  const seen = new Set<string>();
  const placeById = new Map(parsed.graph.places.map((p) => [p.id, p]));
  const nodeById = new Map(parsed.graph.nodes.map((n) => [n.id, n]));
  for (const s of parsed.stores.stores) {
    if (seen.has(s.id)) issues.push(err('duplicate_id', s.id, `Duplicate store id ${s.id}`));
    seen.add(s.id);
    const pattern = s.kind === 'store' ? ID_PATTERNS.store : ID_PATTERNS.kiosk;
    if (!pattern.test(s.id)) issues.push(err('id_format', s.id, `${s.id} does not match the ${s.kind} id scheme`));
    if (!s.id.includes(`-${s.floor}-`)) issues.push(err('store_floor', s.id, `${s.id} id does not match floor ${s.floor}`));
    if (unitsInLayout.get(s.id) !== s.floor) issues.push(err('store_no_layout', s.id, `${s.id} has no rectangle in the ${s.floor} layout`));
    const place = placeById.get(s.id);
    const node = place === undefined ? undefined : nodeById.get(place.nodeId);
    if (place === undefined) issues.push(err('store_no_place', s.id, `${s.id} has no place in graph.json`));
    else if (node?.kind !== 'ENTRANCE') issues.push(err('store_entrance', s.id, `${s.id} entrance is not an ENTRANCE node`));
    else if (place.name !== s.name) issues.push(err('store_name', s.id, `${s.id} name differs between stores.json and graph.json`));
  }
  for (const id of unitsInLayout.keys()) {
    if (!seen.has(id)) issues.push(err('layout_no_store', id, `${id} is in a layout but not in stores.json`));
  }
  return issues;
}

function checkLandmarks(parsed: Required<Pick<Parsed, 'landmarks' | 'graph'>> & Parsed): Issue[] {
  const issues: Issue[] = [];
  const nodeById = new Map(parsed.graph.nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  for (const l of parsed.landmarks.landmarks) {
    if (seen.has(l.id)) issues.push(err('duplicate_id', l.id, `Duplicate landmark id ${l.id}`));
    seen.add(l.id);
    if (!ID_PATTERNS.landmark.test(l.id) && !ID_PATTERNS.pillar.test(l.id)) issues.push(err('id_format', l.id, `${l.id} does not match the landmark id scheme`));
    const node = nodeById.get(l.nodeId);
    if (node === undefined) {
      issues.push(err('dangling_reference', l.id, `${l.id} references unknown node ${l.nodeId}`));
      continue;
    }
    if (node.floor !== l.floor) issues.push(err('landmark_floor', l.id, `${l.id} and its node are on different floors`));
    const fire = l.type === 'FSTAIR' || l.type === 'EXIT';
    if (fire && (l.routable || node.kind !== 'FIRE')) issues.push(err('fire_routable', l.id, `${l.id} must be non-routable and use a FIRE node`));
    if (!fire && (!l.routable || node.kind === 'FIRE')) issues.push(err('landmark_routable', l.id, `${l.id} must be routable and not use a FIRE node`));
    if (l.aliases.some((a) => a !== a.trim())) issues.push(err('alias_format', l.id, `${l.id} has an alias with surrounding spaces`));
  }
  return issues;
}

function checkTaxonomy(taxonomy: Taxonomy): Issue[] {
  const issues: Issue[] = [];
  for (const id of ['footwear.running-shoes', 'apparel.formal-shirts', 'gifts.birthday']) {
    if (!taxonomy.categories.some((c) => c.id === id)) issues.push(err('taxonomy_missing', id, `Required category ${id} is missing`));
  }
  const aliasOwner = new Map<string, string>();
  for (const c of taxonomy.categories) {
    if (PRODUCT_CODE_BY_CATEGORY[c.id] === undefined) issues.push(err('taxonomy_code', c.id, `${c.id} has no product id code`));
    for (const alias of c.aliases.map((a) => a.toLowerCase())) {
      const owner = aliasOwner.get(alias);
      if (owner !== undefined && owner !== c.id) issues.push(err('alias_clash', c.id, `Alias "${alias}" belongs to ${owner} and ${c.id}`));
      aliasOwner.set(alias, c.id);
    }
  }
  return issues;
}

function checkProducts(parsed: Required<Pick<Parsed, 'products' | 'stores' | 'categories'>> & Parsed): Issue[] {
  const issues: Issue[] = [];
  const categories = new Map(parsed.categories.categories.map((c) => [c.id, c]));
  const stores = new Map(parsed.stores.stores.map((s) => [s.id, s]));
  const seen = new Set<string>();
  for (const p of parsed.products.products) {
    if (seen.has(p.id)) issues.push(err('duplicate_id', p.id, `Duplicate product id ${p.id}`));
    seen.add(p.id);
    const category = categories.get(p.category);
    if (category === undefined) {
      issues.push(err('unknown_category', p.id, `${p.id} uses category ${p.category} that is not in the taxonomy`));
      continue;
    }
    const code = PRODUCT_CODE_BY_CATEGORY[p.category];
    if (code === undefined || !p.id.startsWith(`PR-${code}-`)) issues.push(err('product_code', p.id, `${p.id} does not use the id code of ${p.category}`));
    if (p.subcategory !== undefined && !category.subcategories.includes(p.subcategory)) {
      issues.push(err('unknown_subcategory', p.id, `${p.id} subcategory ${p.subcategory} is not allowed for ${p.category}`));
    }
    if (p.subcategory === undefined && category.subcategories.length > 0) issues.push(err('missing_subcategory', p.id, `${p.id} needs a subcategory`));
    for (const [key, value] of Object.entries(p.attributes)) {
      const allowed = category.attributes[key];
      if (allowed === undefined) issues.push(err('unknown_attribute', p.id, `${p.id} attribute ${key} is not allowed for ${p.category}`));
      else if (!allowed.includes(value)) issues.push(err('unknown_attribute_value', p.id, `${p.id} attribute ${key}=${value} is not allowed`));
    }
    for (const key of Object.keys(category.attributes)) {
      if (p.attributes[key] === undefined) issues.push(err('missing_attribute', p.id, `${p.id} is missing attribute ${key}`));
    }
    const store = stores.get(p.storeId);
    if (store === undefined) issues.push(err('dangling_reference', p.id, `${p.id} references unknown store ${p.storeId}`));
    else if (store.floor !== p.floor) issues.push(err('product_floor', p.id, `${p.id} floor differs from its store floor`));
    if (p.priceMaxInr !== undefined && p.priceMaxInr < p.priceInr) issues.push(err('price_range', p.id, `${p.id} priceMaxInr is below priceInr`));
  }
  return issues;
}

function checkScenarios(parsed: Required<Pick<Parsed, 'scenarios' | 'stores' | 'landmarks' | 'categories'>> & Parsed, fixtureExists: (path: string) => boolean): Issue[] {
  const issues: Issue[] = [];
  const stores = new Set(parsed.stores.stores.map((s) => s.id));
  const landmarks = new Set(parsed.landmarks.landmarks.map((l) => l.id));
  const categories = new Set(parsed.categories.categories.map((c) => c.id));
  const ids = new Set<string>();
  const need = (kind: string, id: string, ok: boolean, sc: string): void => {
    if (!ok) issues.push(err('scenario_reference', sc, `${sc} references unknown ${kind} ${id}`));
  };
  for (const s of parsed.scenarios.scenarios) {
    if (ids.has(s.id)) issues.push(err('duplicate_id', s.id, `Duplicate scenario id ${s.id}`));
    ids.add(s.id);
    if (s.startLandmarkId !== undefined) need('landmark', s.startLandmarkId, landmarks.has(s.startLandmarkId), s.id);
    for (const id of s.landmarkIds ?? []) need('landmark', id, landmarks.has(id), s.id);
    for (const id of [...(s.stopIds ?? []), ...(s.storeIds ?? [])]) need('store', id, stores.has(id), s.id);
    for (const c of s.categories ?? []) need('category', c, categories.has(c), s.id);
    if (s.fixture !== undefined) need('fixture', s.fixture, fixtureExists(s.fixture), s.id);
  }
  for (const kind of SCENARIO_KINDS) {
    if (!parsed.scenarios.scenarios.some((s) => s.kind === kind)) issues.push(err('scenario_coverage', kind, `No scenario of kind ${kind}`));
  }
  const route = parsed.scenarios.scenarios.find((s) => s.kind === 'multi-floor-route');
  if (route !== undefined) {
    const startFloor = /^LM-([A-Z]+)-/.exec(route.startLandmarkId ?? '')?.[1];
    const floorsOfStops = new Set((route.stopIds ?? []).map((id) => /-([A-Z]+)-/.exec(id)?.[1]));
    floorsOfStops.delete(startFloor);
    if (floorsOfStops.size < 2) issues.push(err('scenario_coverage', route.id, 'The multi-floor route must reach stores on two floors other than the start floor'));
  }
  return issues;
}

/** Demo coverage and scale targets from mall-data.md sections 3 and 10. */
function checkCoverage(parsed: Required<Pick<Parsed, 'stores' | 'products' | 'landmarks' | 'graph'>> & Parsed): Issue[] {
  const issues: Issue[] = [];
  const total = parsed.stores.stores.length;
  if (total < 60 || total > 70) issues.push(err('scale', 'stores', `Stores and kiosks: ${total}; target is 60 to 70`));
  const count = parsed.products.products.length;
  if (count < 150 || count > 250) issues.push(err('scale', 'products', `Products: ${count}; target is 150 to 250`));
  for (const f of FLOOR_IDS) {
    if (!parsed.stores.stores.some((s) => s.floor === f)) issues.push(err('coverage', f, `Floor ${f} has no stores`));
    const lms = parsed.landmarks.landmarks.filter((l) => l.floor === f && l.type !== 'P').length;
    if (lms < 5 || lms > 22) issues.push(err('scale', f, `Floor ${f} has ${lms} non-store landmarks; expected about 5 to 22 including fire stairs and exits`));
  }
  const products = parsed.products.products;
  const brandsFor = (category: string, maxPrice = Infinity): Set<string> =>
    new Set(products.filter((p) => p.category === category && p.priceInr < maxPrice).map((p) => p.brand));
  const running = brandsFor('footwear.running-shoes', 4000);
  if (!running.has('Nike') || !running.has('Adidas')) issues.push(err('coverage', 'running-shoes', 'Nike and Adidas running shoes under 4,000 rupees are required'));
  const otherBrands = [...brandsFor('footwear.running-shoes')].filter((b) => b !== 'Nike' && b !== 'Adidas');
  if (otherBrands.length < 2) issues.push(err('coverage', 'running-shoes', 'At least two other running shoe brands are required'));
  const shirts = products.filter((p) => p.category === 'apparel.formal-shirts');
  if (new Set(shirts.map((p) => p.brand)).size < 3 || new Set(shirts.map((p) => p.attributes.material)).size < 2) {
    issues.push(err('coverage', 'formal-shirts', 'Formal shirts need at least three brands and two materials'));
  }
  const gifts = products.filter((p) => p.category === 'gifts.birthday' && p.priceInr < 2000);
  if (new Set(gifts.map((p) => p.floor)).size < 3) issues.push(err('coverage', 'gifts', 'Birthday gifts under 2,000 rupees are needed on at least three floors'));
  if (new Set(gifts.map((p) => p.attributes.giftType)).size < 3) issues.push(err('coverage', 'gifts', 'Birthday gifts need at least three gift types'));
  if (!parsed.landmarks.landmarks.some((l) => l.id === 'LM-LGF-P-B12')) issues.push(err('coverage', 'pillar', 'Pillar LM-LGF-P-B12 is required for the demo start'));
  if (parsed.landmarks.landmarks.filter((l) => l.type === 'LIFT' && l.floor === 'UGF').length < 2) issues.push(err('coverage', 'lifts', 'Two lifts on UGF are required for the ambiguous start'));
  const types = new Set(parsed.graph.places.map((p) => p.facilityType));
  for (const t of ['refreshments', 'washroom', 'seating', 'entrance']) {
    if (!types.has(t)) issues.push(err('coverage', t, `No place with facility type ${t}`));
  }
  const names = new Map<string, Set<string>>();
  for (const s of parsed.stores.stores) names.set(s.name, (names.get(s.name) ?? new Set()).add(s.floor));
  if (![...names.values()].some((f) => f.size > 1)) issues.push(err('coverage', 'duplicate-name', 'A store name must appear on two floors for clarification tests'));
  return issues;
}

// ---------------------------------------------------------------------------------------------
// Whole dataset
// ---------------------------------------------------------------------------------------------

export interface CheckOptions {
  /** True when `path` (repository relative) exists. Used for scenario fixtures. */
  fixtureExists: (path: string) => boolean;
}

export function checkDataset(raw: RawDataset, options: CheckOptions): { issues: Issue[]; summary: Summary } {
  const issues: Issue[] = [];
  const parsed = parseDataset(raw, issues);
  const { floors, stores, graph, landmarks, categories, products, scenarios, mall } = parsed;

  if (mall !== undefined && floors !== undefined && floors.mallId !== mall.id) issues.push(err('mall_id', 'floors.json', 'floors.json mallId differs from mall.json'));
  if (floors !== undefined) {
    const orders = floors.floors.map((f) => f.order).sort((a, b) => a - b);
    if (orders.join() !== '0,1,2,3,4') issues.push(err('floor_order', 'floors.json', 'Floor order must be 0 to 4 with no gaps'));
    if (floors.floors.map((f) => f.id).sort().join() !== [...FLOOR_IDS].sort().join()) issues.push(err('floor_ids', 'floors.json', 'Floors must be LGF, UGF, FF, SF and TF'));
  }

  for (const [floor, layout] of Object.entries(parsed.layouts)) {
    if (layout === undefined) continue;
    if (layout.floor !== floor) issues.push(err('layout_floor', `layout/${floor}.json`, `File is for ${floor} but declares ${layout.floor}`));
    if (floors !== undefined) issues.push(...checkLayout(layout, floors));
  }

  if (graph !== undefined) {
    issues.push(...checkGraph(graph, floors?.extent));
    issues.push(...checkNodesWalkable(graph, parsed.layouts));
    // Connectors must exist for every lift, escalator and staircase between adjacent floors.
    const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
    if (landmarks !== undefined) {
      const need = new Map<string, Set<string>>();
      for (const l of landmarks.landmarks) {
        if (l.type !== 'LIFT' && l.type !== 'ESC' && l.type !== 'STAIR') continue;
        const key = `${l.type}-${l.id.slice(-2)}`;
        need.set(key, (need.get(key) ?? new Set()).add(l.floor));
      }
      for (const [key, set] of need) {
        if (set.size !== FLOOR_IDS.length) issues.push(err('shaft_floors', key, `${key} is not present on all five floors`));
      }
      const used = new Set(graph.connectors.flatMap((c) => [nodeById.get(c.from)?.id ?? '', nodeById.get(c.to)?.id ?? '']));
      for (const l of landmarks.landmarks) {
        if ((l.type === 'LIFT' || l.type === 'ESC' || l.type === 'STAIR') && !used.has(l.nodeId)) {
          issues.push(err('connector_unused', l.id, `${l.id} has no connector`));
        }
      }
    }
  }
  if (stores !== undefined && graph !== undefined) issues.push(...checkStores({ ...parsed, stores, graph }));
  if (landmarks !== undefined && graph !== undefined) issues.push(...checkLandmarks({ ...parsed, landmarks, graph }));
  if (categories !== undefined) issues.push(...checkTaxonomy(categories));
  if (products !== undefined && stores !== undefined && categories !== undefined) issues.push(...checkProducts({ ...parsed, products, stores, categories }));
  if (scenarios !== undefined && stores !== undefined && landmarks !== undefined && categories !== undefined) {
    issues.push(...checkScenarios({ ...parsed, scenarios, stores, landmarks, categories }, options.fixtureExists));
  }
  if (stores !== undefined && products !== undefined && landmarks !== undefined && graph !== undefined) {
    issues.push(...checkCoverage({ ...parsed, stores, products, landmarks, graph }));
  }

  // Generated files carry no hand edits: regenerate and compare byte for byte.
  const layoutList = Object.values(parsed.layouts).filter((l): l is Layout => l !== undefined);
  if (floors !== undefined && stores !== undefined && layoutList.length === FLOOR_IDS.length && graph !== undefined && landmarks !== undefined) {
    try {
      const fresh = generateGraph({ floors, layouts: layoutList, stores });
      if (formatJson(fresh.graph) !== formatJson(raw.graph)) issues.push(err('stale_generated', 'graph.json', 'graph.json differs from the generator output. Run npm run generate:graph (never edit it by hand)'));
      if (formatJson(fresh.landmarks) !== formatJson(raw.landmarks)) issues.push(err('stale_generated', 'landmarks.json', 'landmarks.json differs from the generator output. Run npm run generate:graph'));
    } catch (error) {
      issues.push(err('generator_failed', 'graph.json', `The generator failed: ${error instanceof Error ? error.message : String(error)}`));
    }
  }

  // JSON schema files must match the Zod schemas.
  const wanted = jsonSchemaTexts();
  for (const [name, text] of Object.entries(wanted)) {
    const actual = raw.schemaText[name];
    if (actual === undefined) issues.push(err('schema_file_missing', `${name}.schema.json`, `data/schemas/${name}.schema.json is missing. Run npm run generate:schemas`));
    else if (actual !== text) issues.push(err('schema_file_stale', `${name}.schema.json`, `data/schemas/${name}.schema.json is out of date. Run npm run generate:schemas`));
  }

  if (stores?.status === 'awaiting-owner-approval') issues.push({ level: 'info', code: 'awaiting_approval', where: 'stores.json', message: 'The store roster is PROPOSED and awaiting owner approval' });
  if (products?.status === 'awaiting-owner-approval') issues.push({ level: 'info', code: 'awaiting_approval', where: 'products.json', message: 'The catalogue is PROPOSED and awaiting owner approval' });

  const pillarCount = Object.values(parsed.layouts).reduce((n, l) => n + (l?.pillars.length ?? 0), 0);
  const summary: Summary = {
    stores: stores?.stores.filter((s) => s.kind === 'store').length ?? 0,
    kiosks: stores?.stores.filter((s) => s.kind === 'kiosk').length ?? 0,
    products: products?.products.length ?? 0,
    categories: categories?.categories.length ?? 0,
    nodes: graph?.nodes.length ?? 0,
    edges: graph?.edges.length ?? 0,
    connectors: graph?.connectors.length ?? 0,
    places: graph?.places.length ?? 0,
    landmarks: landmarks?.landmarks.length ?? 0,
    pillars: pillarCount,
  };
  return { issues, summary };
}
