import type { ConnectorData, EdgeData, GraphData, NodeData, PlaceData } from '../types';

const FLOOR_IDS = ['LGF', 'UGF', 'FF', 'SF', 'TF'] as const;
const FLOOR_NAMES = ['Lower Ground Floor', 'Upper Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'] as const;

export interface GridOptions {
  /** 1 to 5. */
  floors: number;
  cols: number;
  rows: number;
  /** Distance between neighbouring grid nodes, metres. Default 5. */
  spacingM?: number;
  storesPerFloor?: number;
  seed?: number;
}

/** Small deterministic pseudo-random generator (mulberry32). */
export function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n: number): string => String(n).padStart(4, '0');

/**
 * Builds a grid graph per floor with a lift at the north-west corner, an escalator pair at the
 * north-east corner and stairs at the south-west corner, all joining adjacent floors both ways.
 * Test-only: used for property tests and the benchmark.
 */
export function buildGridData(options: GridOptions): GraphData {
  const { floors, cols, rows } = options;
  const spacing = options.spacingM ?? 5;
  const random = makeRandom(options.seed ?? 1);
  const nodes: NodeData[] = [];
  const edges: EdgeData[] = [];
  const connectors: ConnectorData[] = [];
  const places: PlaceData[] = [];
  const floorIds = FLOOR_IDS.slice(0, floors);
  const nodeId = (f: string, x: number, y: number): string => `${f}-N${pad(y * cols + x + 1)}`;
  const connectorSpots = [
    { type: 'LIFT', x: 0, y: 0 },
    { type: 'ESC', x: cols - 1, y: 0 },
    { type: 'STAIR', x: 0, y: rows - 1 },
  ] as const;

  for (const f of floorIds) {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const isConnector = connectorSpots.some((s) => s.x === x && s.y === y);
        nodes.push({ id: nodeId(f, x, y), floor: f, x: x * spacing, y: y * spacing, kind: isConnector ? 'CONNECTOR' : 'CORRIDOR' });
        if (x + 1 < cols) {
          const [a, b] = [nodeId(f, x, y), nodeId(f, x + 1, y)];
          edges.push({ id: `E-${a}-${b}`, from: a, to: b, lengthM: spacing, corridorId: `R${y}` });
        }
        if (y + 1 < rows) {
          const [a, b] = [nodeId(f, x, y), nodeId(f, x, y + 1)];
          edges.push({ id: `E-${a}-${b}`, from: a, to: b, lengthM: spacing, corridorId: `C${x}` });
        }
      }
    }
    const count = options.storesPerFloor ?? 6;
    for (let k = 1; k <= count; k += 1) {
      const x = Math.floor(random() * cols);
      const y = Math.floor(random() * rows);
      places.push({
        id: `ST-${f}-${String(k).padStart(3, '0')}`,
        name: `Store ${f} ${k}`,
        kind: 'store',
        floor: f,
        x: x * spacing,
        y: y * spacing,
        nodeId: nodeId(f, x, y),
      });
    }
    places.push({
      id: `LM-${f}-WC-01`,
      name: `Washroom ${f}`,
      kind: 'facility',
      facilityType: 'washroom',
      floor: f,
      x: Math.floor(cols / 2) * spacing,
      y: 0,
      nodeId: nodeId(f, Math.floor(cols / 2), 0),
    });
  }

  for (const spot of connectorSpots) {
    let k = 1;
    for (let i = 0; i + 1 < floorIds.length; i += 1) {
      const lower = floorIds[i];
      const upper = floorIds[i + 1];
      if (lower === undefined || upper === undefined) continue;
      for (const [from, to] of [[lower, upper], [upper, lower]] as const) {
        connectors.push({
          id: `CN-${spot.type}-${String(k).padStart(2, '0')}`,
          type: spot.type,
          from: nodeId(from, spot.x, spot.y),
          to: nodeId(to, spot.x, spot.y),
        });
        k += 1;
      }
    }
  }

  return {
    floors: floorIds.map((id, order) => ({ id, name: FLOOR_NAMES[order] ?? id, order })),
    nodes,
    edges,
    connectors,
    places,
  };
}
