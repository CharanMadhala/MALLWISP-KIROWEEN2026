import { buildGraph } from '../build-graph';
import { shortestPaths } from '../shortest-path';
import type { Graph, PathStep, PlaceData } from '../types';

export interface Point {
  x: number;
  y: number;
}

export interface ChainOptions {
  /** Corridor ID of each edge along the chain (length points - 1). Omit for no corridor IDs. */
  corridors?: (string | undefined)[];
  /** Adds a side spur at chain node k (0-based), giving that node an extra walking neighbour. */
  spurs?: Record<number, Point>;
  /** The destination store, created at the last chain node. */
  destination?: Point;
  /** Extra landmark places on the floor. */
  landmarks?: { id: string; name: string; x: number; y: number }[];
}

export interface Chain {
  graph: Graph;
  nodeIds: string[];
  steps: PathStep[];
  destinationId: string;
  destination: PlaceData;
}

const nodeId = (n: number): string => `LGF-N${String(n).padStart(3, '0')}`;

/** A single-floor chain of nodes joined in order, edge lengths from the coordinates. */
export function chainGraph(points: readonly Point[], options: ChainOptions = {}): Chain {
  const nodes = points.map((p, i) => ({ id: nodeId(i + 1), floor: 'LGF', x: p.x, y: p.y, kind: 'CORRIDOR' as const }));
  const edges = points.slice(1).map((p, i) => {
    const a = points[i];
    if (a === undefined) throw new Error('chain needs points');
    const edge: { id: string; from: string; to: string; lengthM: number; corridorId?: string } = {
      id: `E-${nodeId(i + 1)}-${nodeId(i + 2)}`,
      from: nodeId(i + 1),
      to: nodeId(i + 2),
      lengthM: Math.hypot(p.x - a.x, p.y - a.y),
    };
    const corridor = options.corridors?.[i];
    if (corridor !== undefined) edge.corridorId = corridor;
    return edge;
  });
  let extra = points.length;
  for (const [k, spur] of Object.entries(options.spurs ?? {})) {
    const base = points[Number(k)];
    if (base === undefined) throw new Error('spur needs a chain node');
    extra += 1;
    nodes.push({ id: nodeId(extra), floor: 'LGF', x: spur.x, y: spur.y, kind: 'CORRIDOR' });
    edges.push({
      id: `E-${nodeId(Number(k) + 1)}-${nodeId(extra)}`,
      from: nodeId(Number(k) + 1),
      to: nodeId(extra),
      lengthM: Math.hypot(spur.x - base.x, spur.y - base.y),
    });
  }
  const last = points[points.length - 1] ?? { x: 0, y: 0 };
  const dest = options.destination ?? last;
  const destinationPlace: PlaceData = {
    id: 'ST-LGF-900',
    name: 'Target Store',
    kind: 'store',
    floor: 'LGF',
    x: dest.x,
    y: dest.y,
    nodeId: nodeId(points.length),
  };
  const places: PlaceData[] = [
    destinationPlace,
    ...(options.landmarks ?? []).map((l) => ({
      id: l.id,
      name: l.name,
      kind: 'facility' as const,
      facilityType: 'landmark',
      floor: 'LGF',
      x: l.x,
      y: l.y,
      nodeId: nodeId(1),
    })),
  ];
  const built = buildGraph({
    floors: [{ id: 'LGF', name: 'Lower Ground Floor', order: 0 }],
    nodes,
    edges,
    connectors: [],
    places,
  });
  if (!built.ok) throw new Error(`chain graph invalid: ${built.errors.map((e) => e.code).join(',')}`);
  const graph = built.graph;
  const first = graph.nodeIndex.get(nodeId(1)) ?? 0;
  const target = graph.nodeIndex.get(nodeId(points.length)) ?? 0;
  const search = shortestPaths(graph, first, [target], { preference: 'lift' });
  return {
    graph,
    nodeIds: points.map((_, i) => nodeId(i + 1)),
    steps: search.pathTo(target) ?? [],
    destinationId: destinationPlace.id,
    destination: destinationPlace,
  };
}
