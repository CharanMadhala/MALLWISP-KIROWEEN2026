import { ROUTING_CONFIG } from './config';
import { getNode } from './graph-utils';
import type { Checkpoint, CheckpointKind, Graph, PathStep } from './types';

const EPSILON = 1e-9;

interface Vector {
  x: number;
  y: number;
}

/** Walking direction from one node to the next, or null when they share coordinates. */
export function direction(graph: Graph, fromId: string, toId: string): Vector | null {
  const a = getNode(graph, fromId);
  const b = getNode(graph, toId);
  const v = { x: b.x - a.x, y: b.y - a.y };
  return Math.abs(v.x) < EPSILON && Math.abs(v.y) < EPSILON ? null : v;
}

/** Heading change in degrees between two directions, 0 to 180. */
export function headingChangeDeg(a: Vector, b: Vector): number {
  const cross = a.x * b.y - a.y * b.x;
  const dot = a.x * b.x + a.y * b.y;
  return (Math.abs(Math.atan2(cross, dot)) * 180) / Math.PI;
}

function walkingNeighbourCount(graph: Graph, nodeId: string): number {
  const rank = graph.nodeIndex.get(nodeId);
  const arcs = rank === undefined ? [] : (graph.arcs[rank] ?? []);
  return new Set(arcs.filter((a) => a.kind === 'WALK').map((a) => a.to)).size;
}

/**
 * Extracts the checkpoints of one leg (design section 7). `fromNodeId` is the leg start.
 * Connector entries, connector exits and the destination are always kept. Turns and junctions
 * are kept only when at least `minSpacingM` of walking lies behind them.
 */
export function extractCheckpoints(graph: Graph, fromNodeId: string, steps: readonly PathStep[]): Checkpoint[] {
  const rules = ROUTING_CONFIG.checkpoint;
  const nodeIds = [fromNodeId, ...steps.map((s) => s.to)];
  const checkpoints: Checkpoint[] = [];
  let sinceLastM = 0;

  const keep = (nodeIndex: number, kind: CheckpointKind): void => {
    const nodeId = nodeIds[nodeIndex] ?? fromNodeId;
    const checkpoint: Checkpoint = {
      index: checkpoints.length,
      nodeIndex,
      nodeId,
      floorId: getNode(graph, nodeId).floor,
      kind,
      distanceFromPreviousM: sinceLastM,
    };
    if (kind === 'connector_exit') checkpoint.confirmFloorChange = true;
    checkpoints.push(checkpoint);
    sinceLastM = 0;
  };

  for (let i = 0; i <= steps.length; i += 1) {
    const incoming = steps[i - 1];
    const outgoing = steps[i];
    if (incoming?.type === 'WALK') sinceLastM += incoming.lengthM;

    const exits = incoming !== undefined && incoming.type !== 'WALK' && incoming.type !== outgoing?.type;
    const enters = outgoing !== undefined && outgoing.type !== 'WALK' && outgoing.type !== incoming?.type;
    if (exits) keep(i, 'connector_exit');
    if (outgoing === undefined) {
      keep(i, 'destination');
      break;
    }
    if (enters) keep(i, 'connector_entry');
    if (exits || enters || incoming?.type !== 'WALK' || outgoing.type !== 'WALK') continue;

    const nodeId = nodeIds[i] ?? fromNodeId;
    const before = direction(graph, nodeIds[i - 1] ?? fromNodeId, nodeId);
    const after = direction(graph, nodeId, nodeIds[i + 1] ?? nodeId);
    const angle = before !== null && after !== null ? headingChangeDeg(before, after) : 0;
    const isTurn = angle >= rules.turnAngleDeg - EPSILON;

    let isJunction = false;
    if (walkingNeighbourCount(graph, nodeId) >= rules.junctionMinDegree) {
      const inCorridor = graph.edges.get(incoming.id)?.corridorId;
      const outCorridor = graph.edges.get(outgoing.id)?.corridorId;
      isJunction =
        inCorridor !== undefined && outCorridor !== undefined
          ? inCorridor !== outCorridor
          : angle >= rules.junctionAngleDeg - EPSILON;
    }

    if ((isTurn || isJunction) && sinceLastM >= rules.minSpacingM - EPSILON) keep(i, isTurn ? 'turn' : 'junction');
  }
  return checkpoints;
}
