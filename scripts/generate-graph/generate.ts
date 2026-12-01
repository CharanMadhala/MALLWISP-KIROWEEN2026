// Pure graph generator (mall-data.md section 6B). Input: the authored layouts, floors and stores.
// Output: `graph.json` content (shape of `GraphData`) and `landmarks.json` content. No file access,
// no randomness, no clock: the same input always gives the same output.
import type { FloorId, FloorsFile, GraphFile, LandmarksFile, Layout, StoresFile } from '../../data/schemas/index.ts';

type NodeKind = GraphFile['nodes'][number]['kind'];
type LandmarkOut = LandmarksFile['landmarks'][number];
type LayoutLandmark = Layout['landmarks'][number];

export interface GenerateInput {
  floors: FloorsFile;
  layouts: readonly Layout[];
  stores: StoresFile;
}

export interface GenerateOutput {
  graph: GraphFile;
  landmarks: LandmarksFile;
}

interface Draft {
  key: string;
  x: number;
  y: number;
  kind: NodeKind;
}

interface CorridorDraft {
  id: string;
  pts: [number, number][];
  /** Node keys on this corridor, with the distance along it. */
  stops: Map<string, number>;
}

/** Pillars join a node already within this distance on the same corridor instead of adding a new one. */
const PILLAR_SNAP_M = 1.5;
const FACILITY_TYPE: Readonly<Record<string, string>> = {
  WC: 'washroom',
  SEAT: 'seating',
  FOOD: 'refreshments',
  ENT: 'entrance',
};

const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const r2 = (v: number): number => Math.round(v * 100) / 100;
const keyOf = (x: number, y: number): string => `${r3(x)},${r3(y)}`;
const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const dist = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(ax - bx, ay - by);

function nearestOnSegment(
  px: number,
  py: number,
  a: readonly [number, number],
  b: readonly [number, number],
): { x: number; y: number; d: number; along: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const u = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len2));
  const x = a[0] + u * dx;
  const y = a[1] + u * dy;
  return { x, y, d: dist(px, py, x, y), along: u * Math.sqrt(len2) };
}

function buildFloor(layout: Layout, storeById: ReadonlyMap<string, StoresFile['stores'][number]>) {
  const floor = layout.floor;
  const drafts = new Map<string, Draft>();
  const edgeDrafts: { a: string; b: string; corridorId?: string }[] = [];
  const corridors: CorridorDraft[] = layout.corridors.map((c) => ({ id: c.id, pts: c.points.map(([x, y]) => [x, y]), stops: new Map() }));

  const addDraft = (x: number, y: number, kind: NodeKind): string => {
    const key = keyOf(x, y);
    const existing = drafts.get(key);
    if (existing !== undefined) {
      if (existing.kind !== kind) throw new Error(`${floor}: ${kind} node at ${key} collides with ${existing.kind}`);
      return key;
    }
    drafts.set(key, { key, x: r3(x), y: r3(y), kind });
    return key;
  };

  // Corridor vertices first, so crossings share nodes.
  for (const c of corridors) {
    let along = 0;
    c.pts.forEach((p, i) => {
      const prev = c.pts[i - 1];
      if (prev !== undefined) along += dist(prev[0], prev[1], p[0], p[1]);
      const key = addDraft(p[0], p[1], 'CORRIDOR');
      c.stops.set(key, along);
    });
  }

  /** Joins a point to the nearest corridor centre-line; returns the node key on the corridor. */
  const attach = (x: number, y: number, snap: number): string => {
    let best: { c: CorridorDraft; px: number; py: number; d: number; t: number } | undefined;
    for (const c of corridors) {
      let base = 0;
      for (let i = 1; i < c.pts.length; i++) {
        const a = c.pts[i - 1];
        const b = c.pts[i];
        if (a === undefined || b === undefined) continue;
        const hit = nearestOnSegment(x, y, a, b);
        if (best === undefined || hit.d < best.d - 1e-9) best = { c, px: hit.x, py: hit.y, d: hit.d, t: base + hit.along };
        base += dist(a[0], a[1], b[0], b[1]);
      }
    }
    if (best === undefined) throw new Error(`${floor}: no corridor to attach ${x},${y}`);
    const chosen = best;
    if (snap > 0) {
      let near: { key: string; d: number } | undefined;
      for (const key of [...chosen.c.stops.keys()].sort()) {
        const d = drafts.get(key);
        if (d === undefined) continue;
        const dd = dist(d.x, d.y, chosen.px, chosen.py);
        if (dd <= snap && (near === undefined || dd < near.d - 1e-9)) near = { key, d: dd };
      }
      if (near !== undefined) return near.key;
    }
    const key = addDraft(chosen.px, chosen.py, 'CORRIDOR');
    chosen.c.stops.set(key, chosen.t);
    return key;
  };

  const connectStub = (key: string, x: number, y: number): void => {
    const target = attach(x, y, 0);
    if (target === key) throw new Error(`${floor}: feature at ${key} sits on a corridor centre-line`);
    edgeDrafts.push({ a: key, b: target });
  };

  const placeDrafts: { id: string; key: string; stored: boolean }[] = [];
  const landmarkDrafts: { lm: LayoutLandmark; key: string }[] = [];

  // 1. Store and kiosk entrances.
  for (const u of layout.units) {
    const key = addDraft(u.entrance.x, u.entrance.y, 'ENTRANCE');
    connectStub(key, u.entrance.x, u.entrance.y);
    placeDrafts.push({ id: u.id, key, stored: true });
  }

  // 2. Authored landmarks in file order (sorted by id for stability).
  const sortedLandmarks = [...layout.landmarks].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const lm of sortedLandmarks) {
    const { x, y } = lm.at;
    let key: string;
    switch (lm.type) {
      case 'LIFT':
      case 'ESC':
      case 'STAIR':
        key = addDraft(x, y, 'CONNECTOR');
        connectStub(key, x, y);
        break;
      case 'WC':
      case 'SEAT':
      case 'FOOD':
        key = addDraft(x, y, 'FACILITY');
        connectStub(key, x, y);
        placeDrafts.push({ id: lm.id, key, stored: false });
        break;
      case 'ENT':
        key = addDraft(x, y, 'ENTRANCE');
        connectStub(key, x, y);
        placeDrafts.push({ id: lm.id, key, stored: false });
        break;
      case 'EXIT':
      case 'FSTAIR':
        key = addDraft(x, y, 'FIRE');
        break;
      case 'ATRIUM':
      case 'BRIDGE':
        key = attach(x, y, PILLAR_SNAP_M);
        break;
    }
    landmarkDrafts.push({ lm, key });
  }

  // 3. Pillars join the nearest walkable corridor point.
  const pillarKeys = [...layout.pillars]
    .sort((a, b) => (a.col === b.col ? a.row - b.row : a.col < b.col ? -1 : 1))
    .map((p) => ({ p, key: attach(p.at.x, p.at.y, PILLAR_SNAP_M) }));

  // 4. Corridor edges between consecutive stops.
  for (const c of corridors) {
    const ordered = [...c.stops.entries()].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
    for (let i = 1; i < ordered.length; i++) {
      const a = ordered[i - 1];
      const b = ordered[i];
      if (a === undefined || b === undefined || a[0] === b[0]) continue;
      edgeDrafts.push({ a: a[0], b: b[0], corridorId: c.id });
    }
  }

  // 5. Node IDs by position, so numbering is stable for a given layout.
  const ordered = [...drafts.values()].sort((a, b) => a.y - b.y || a.x - b.x);
  if (ordered.length > 999) throw new Error(`${floor}: more than 999 nodes`);
  const idByKey = new Map<string, string>();
  ordered.forEach((d, i) => idByKey.set(d.key, `${floor}-N${pad(i + 1, 3)}`));
  const nodeId = (key: string): string => {
    const id = idByKey.get(key);
    if (id === undefined) throw new Error(`${floor}: unknown node ${key}`);
    return id;
  };

  const nodes = ordered.map((d) => ({ id: nodeId(d.key), floor, x: d.x, y: d.y, kind: d.kind }));
  const seenEdges = new Set<string>();
  const edges: GraphFile['edges'] = [];
  for (const e of edgeDrafts) {
    const [from, to] = [nodeId(e.a), nodeId(e.b)].sort() as [string, string];
    const id = `E-${from}-${to}`;
    if (seenEdges.has(id)) continue;
    seenEdges.add(id);
    const da = drafts.get(e.a);
    const db = drafts.get(e.b);
    if (da === undefined || db === undefined) throw new Error(`${floor}: edge draft without nodes`);
    const lengthM = r2(dist(da.x, da.y, db.x, db.y));
    edges.push(e.corridorId === undefined ? { id, from, to, lengthM } : { id, from, to, lengthM, corridorId: e.corridorId });
  }

  const places: GraphFile['places'] = placeDrafts.map((pd) => {
    const draft = drafts.get(pd.key);
    if (draft === undefined) throw new Error(`${floor}: place without node`);
    if (pd.stored) {
      const store = storeById.get(pd.id);
      if (store === undefined) throw new Error(`${pd.id} is in the layout but not in stores.json`);
      const base = { id: pd.id, name: store.name, kind: 'store' as const, floor, x: draft.x, y: draft.y, nodeId: nodeId(pd.key) };
      return store.facilityType === undefined ? base : { ...base, facilityType: store.facilityType };
    }
    const lm = layout.landmarks.find((l) => l.id === pd.id);
    if (lm === undefined) throw new Error(`${pd.id} landmark missing`);
    const facilityType = FACILITY_TYPE[lm.type];
    const base = { id: pd.id, name: lm.name, kind: 'facility' as const, floor, x: draft.x, y: draft.y, nodeId: nodeId(pd.key) };
    return facilityType === undefined ? base : { ...base, facilityType };
  });

  const landmarks: LandmarkOut[] = [
    ...landmarkDrafts.map(({ lm, key }): LandmarkOut => ({
      id: lm.id,
      type: lm.type,
      name: lm.name,
      floor,
      x: lm.at.x,
      y: lm.at.y,
      nodeId: nodeId(key),
      routable: lm.type !== 'EXIT' && lm.type !== 'FSTAIR',
      aliases: lm.aliases,
      description: lm.description,
      provenance: lm.provenance,
    })),
    ...pillarKeys.map(({ p, key }): LandmarkOut => {
      const label = `${p.col}${p.row}`;
      return {
        id: `LM-${floor}-P-${label}`,
        type: 'P',
        name: `Pillar ${label}`,
        floor,
        x: p.at.x,
        y: p.at.y,
        nodeId: nodeId(key),
        routable: true,
        aliases: [`pillar ${label}`, label, `${p.col}-${p.row}`, `${p.col} ${p.row}`, `pillar ${p.col}-${p.row}`].map((a) => a.toLowerCase()),
        description: `Numbered structural pillar ${label} on the floor plan grid.`,
        provenance: 'created-demo',
      };
    }),
  ];

  return { nodes, edges, places, landmarks };
}

export function generateGraph(input: GenerateInput): GenerateOutput {
  const floors = [...input.floors.floors].sort((a, b) => a.order - b.order);
  const storeById = new Map(input.stores.stores.map((s) => [s.id, s]));
  const layoutByFloor = new Map<FloorId, Layout>(input.layouts.map((l) => [l.floor, l]));

  const nodes: GraphFile['nodes'] = [];
  const edges: GraphFile['edges'] = [];
  const places: GraphFile['places'] = [];
  const landmarks: LandmarkOut[] = [];
  for (const f of floors) {
    const layout = layoutByFloor.get(f.id);
    if (layout === undefined) throw new Error(`No layout for floor ${f.id}`);
    const built = buildFloor(layout, storeById);
    nodes.push(...built.nodes);
    edges.push(...built.edges);
    places.push(...built.places);
    landmarks.push(...built.landmarks);
  }

  // Floor connectors: one per shaft, bank or staircase between adjacent floors, up and down.
  const shafts = new Map<string, Map<FloorId, { nodeId: string; x: number; y: number }>>();
  for (const lm of landmarks) {
    if (lm.type !== 'LIFT' && lm.type !== 'ESC' && lm.type !== 'STAIR') continue;
    const nn = lm.id.slice(lm.id.lastIndexOf('-') + 1);
    const key = `${lm.type}-${nn}`;
    const byFloor = shafts.get(key) ?? new Map<FloorId, { nodeId: string; x: number; y: number }>();
    byFloor.set(lm.floor, { nodeId: lm.nodeId, x: lm.x, y: lm.y });
    shafts.set(key, byFloor);
  }
  const connectors: GraphFile['connectors'] = [];
  const counters: Record<string, number> = { LIFT: 0, ESC: 0, STAIR: 0 };
  const emit = (type: 'LIFT' | 'ESC' | 'STAIR', from: string, to: string): void => {
    counters[type] = (counters[type] ?? 0) + 1;
    connectors.push({ id: `CN-${type}-${pad(counters[type] ?? 0, 2)}`, type, from, to });
  };
  for (const key of [...shafts.keys()].sort()) {
    const type = key.split('-')[0] as 'LIFT' | 'ESC' | 'STAIR';
    const byFloor = shafts.get(key);
    if (byFloor === undefined) continue;
    for (let i = 1; i < floors.length; i++) {
      const lower = floors[i - 1];
      const upper = floors[i];
      if (lower === undefined || upper === undefined) continue;
      const a = byFloor.get(lower.id);
      const b = byFloor.get(upper.id);
      if (a === undefined || b === undefined) continue;
      emit(type, a.nodeId, b.nodeId);
      emit(type, b.nodeId, a.nodeId);
    }
  }

  const byId = <T extends { id: string }>(list: T[]): T[] => list.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const graph: GraphFile = {
    floors: floors.map((f) => ({ id: f.id, name: f.name, order: f.order })),
    nodes,
    edges: byId(edges),
    connectors,
    places: byId(places),
  };
  return { graph, landmarks: { schemaVersion: 1, generated: true, landmarks: byId(landmarks) } };
}
