import { ROUTING_CONFIG } from './config';
import type {
  Arc,
  BuildGraphResult,
  EdgeData,
  FloorData,
  GraphData,
  GraphError,
  GraphErrorCode,
  NodeData,
  PlaceData,
} from './types';

const CONNECTOR_TYPES: readonly string[] = ['LIFT', 'ESC', 'STAIR'];

export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function addUnique<T extends { id: string }>(
  items: readonly T[],
  label: string,
  errors: GraphError[],
): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    if (map.has(item.id)) {
      errors.push({ code: 'duplicate_id', id: item.id, message: `Duplicate ${label} ID ${item.id}` });
    } else {
      map.set(item.id, item);
    }
  }
  return map;
}

/** Validates the data and builds the indexed graph. Reports every problem found. */
export function buildGraph(data: GraphData): BuildGraphResult {
  const errors: GraphError[] = [];
  const fail = (code: GraphErrorCode, id: string, message: string): void => {
    errors.push({ code, id, message });
  };

  const floors = addUnique<FloorData>(data.floors, 'floor', errors);
  const nodeById = addUnique<NodeData>(data.nodes, 'node', errors);
  const edgeById = addUnique<EdgeData>(data.edges, 'edge', errors);
  addUnique(data.connectors, 'connector', errors);
  const placeById = addUnique<PlaceData>(data.places, 'place', errors);

  for (const node of data.nodes) {
    if (!floors.has(node.floor)) fail('unknown_floor', node.id, `Node ${node.id} uses unknown floor ${node.floor}`);
    if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      fail('invalid_coordinate', node.id, `Node ${node.id} has a non-finite coordinate`);
    }
  }

  const fireTouch = (id: string, nodeId: string): void => {
    if (nodeById.get(nodeId)?.kind === 'FIRE') {
      fail('fire_node_routable', id, `${id} touches fire node ${nodeId}`);
    }
  };

  for (const edge of data.edges) {
    for (const end of [edge.from, edge.to]) {
      if (!nodeById.has(end)) fail('dangling_reference', edge.id, `Edge ${edge.id} references unknown node ${end}`);
      else fireTouch(edge.id, end);
    }
    if (!Number.isFinite(edge.lengthM) || edge.lengthM <= 0) {
      fail('invalid_length', edge.id, `Edge ${edge.id} needs a finite length above 0`);
    }
  }

  for (const connector of data.connectors) {
    if (!CONNECTOR_TYPES.includes(connector.type)) {
      fail('invalid_connector_type', connector.id, `Connector ${connector.id} has unknown type ${String(connector.type)}`);
    }
    const ends: NodeData[] = [];
    for (const end of [connector.from, connector.to]) {
      const node = nodeById.get(end);
      if (node === undefined) {
        fail('dangling_reference', connector.id, `Connector ${connector.id} references unknown node ${end}`);
      } else {
        ends.push(node);
        fireTouch(connector.id, end);
      }
    }
    const [a, b] = ends;
    if (a !== undefined && b !== undefined && ends.length === 2) {
      const fa = floors.get(a.floor);
      const fb = floors.get(b.floor);
      if (fa !== undefined && fb !== undefined && Math.abs(fa.order - fb.order) !== 1) {
        fail('connector_floor_gap', connector.id, `Connector ${connector.id} must join adjacent floors`);
      }
    }
  }

  for (const place of data.places) {
    if (!nodeById.has(place.nodeId)) {
      fail('dangling_reference', place.id, `Place ${place.id} references unknown node ${place.nodeId}`);
    }
    if (!floors.has(place.floor)) fail('unknown_floor', place.id, `Place ${place.id} uses unknown floor ${place.floor}`);
  }

  if (errors.length > 0) return { ok: false, errors };

  const nodes = [...nodeById.values()].sort((a, b) => compareStrings(a.id, b.id));
  const nodeIndex = new Map<string, number>(nodes.map((n, i) => [n.id, i]));
  const rank = (id: string): number => nodeIndex.get(id) ?? -1;

  const arcs: Arc[][] = nodes.map(() => []);
  for (const edge of edgeById.values()) {
    const walkTimeMs = Math.round((edge.lengthM / ROUTING_CONFIG.walkingSpeedMps) * 1000);
    const a = rank(edge.from);
    const b = rank(edge.to);
    const base = { kind: 'WALK' as const, id: edge.id, lengthM: edge.lengthM, walkTimeMs };
    const extra = edge.corridorId === undefined ? {} : { corridorId: edge.corridorId };
    arcs[a]?.push({ ...base, ...extra, to: b });
    arcs[b]?.push({ ...base, ...extra, to: a });
  }
  for (const connector of data.connectors) {
    arcs[rank(connector.from)]?.push({
      to: rank(connector.to),
      kind: connector.type,
      id: connector.id,
      lengthM: 0,
      walkTimeMs: 0,
    });
  }
  for (const list of arcs) list.sort((p, q) => p.to - q.to || compareStrings(p.id, q.id));

  const placeList = [...placeById.values()].sort((a, b) => compareStrings(a.id, b.id));
  const byType = new Map<string, PlaceData[]>();
  for (const place of placeList) {
    if (place.facilityType === undefined) continue;
    const list = byType.get(place.facilityType) ?? [];
    list.push(place);
    byType.set(place.facilityType, list);
  }

  return {
    ok: true,
    graph: { floors, nodes, nodeIndex, arcs, edges: edgeById, places: placeById, placeList, placesByFacilityType: byType },
  };
}
