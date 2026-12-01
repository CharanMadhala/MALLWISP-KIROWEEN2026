import { direction } from './checkpoints';
import { ROUTING_CONFIG } from './config';
import { roundDistanceM } from './format';
import { findRides, getNode } from './graph-utils';
import type { Checkpoint, ConnectorType, Graph, Instruction, PathStep, PlaceData } from './types';

const EPSILON = 1e-9;
const MIN_WALK_INSTRUCTION_M = 5;

const CONNECTOR_NAME: Record<ConnectorType, string> = {
  LIFT: 'the lift',
  ESC: 'the escalator',
  STAIR: 'the stairs',
};

export type Side = 'left' | 'right' | 'ahead';

/** Side from the 2D cross product, with y pointing south: positive is right, negative is left. */
export function sideOf(first: { x: number; y: number }, second: { x: number; y: number }): Side {
  const cross = first.x * second.y - first.y * second.x;
  return cross > EPSILON ? 'right' : cross < -EPSILON ? 'left' : 'ahead';
}

/** Nearest place on the node's floor within the landmark radius. Ties go to the lowest place ID. */
export function nearestLandmark(graph: Graph, nodeId: string, excludePlaceId?: string): PlaceData | null {
  const node = getNode(graph, nodeId);
  const radius = ROUTING_CONFIG.checkpoint.landmarkRadiusM;
  let best: PlaceData | null = null;
  let bestDistance = Infinity;
  for (const place of graph.placeList) {
    if (place.floor !== node.floor || place.id === excludePlaceId) continue;
    const distance = Math.hypot(place.x - node.x, place.y - node.y);
    if (distance <= radius + EPSILON && distance < bestDistance - EPSILON) {
      best = place;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Builds the instruction texts of one leg from fixed templates. The destination place is
 * never used as a landmark within its own leg.
 */
export function buildInstructions(
  graph: Graph,
  fromNodeId: string,
  steps: readonly PathStep[],
  checkpoints: readonly Checkpoint[],
  destination: PlaceData,
): Instruction[] {
  const nodeIds = [fromNodeId, ...steps.map((s) => s.to)];
  const rides = findRides(steps);
  const instructions: Instruction[] = [];
  const add = (instruction: Omit<Instruction, 'index'>): void => {
    instructions.push({ index: instructions.length, ...instruction });
  };
  const landmarkText = (nodeId: string, prefix: string): string => {
    const landmark = nearestLandmark(graph, nodeId, destination.id);
    return landmark === null ? '' : ` ${prefix} ${landmark.name}`;
  };

  for (const checkpoint of checkpoints) {
    if (checkpoint.kind === 'connector_exit') continue;

    const walked = checkpoint.distanceFromPreviousM;
    if (walked >= MIN_WALK_INSTRUCTION_M) {
      const distanceM = roundDistanceM(walked);
      add({
        kind: 'walk',
        text: `Walk ${distanceM} m${landmarkText(checkpoint.nodeId, 'towards')}`,
        distanceM,
        endsAtCheckpoint: checkpoint.index,
      });
    }

    const at = checkpoint.nodeIndex;
    const before = at > 0 ? direction(graph, nodeIds[at - 1] ?? fromNodeId, checkpoint.nodeId) : null;

    if (checkpoint.kind === 'turn' || checkpoint.kind === 'junction') {
      const after = direction(graph, checkpoint.nodeId, nodeIds[at + 1] ?? checkpoint.nodeId);
      const side = before !== null && after !== null ? sideOf(before, after) : 'ahead';
      if (side !== 'ahead') {
        add({
          kind: 'turn',
          text: `Turn ${side}${landmarkText(checkpoint.nodeId, 'at')}`,
          endsAtCheckpoint: checkpoint.index,
        });
      }
    } else if (checkpoint.kind === 'connector_entry') {
      const ride = rides.find((r) => r.firstStep === at);
      const last = ride === undefined ? undefined : steps[ride.lastStep];
      if (ride === undefined || last === undefined) continue;
      const fromFloor = graph.floors.get(checkpoint.floorId);
      const toFloor = graph.floors.get(getNode(graph, last.to).floor);
      const exit = checkpoints.find((c) => c.kind === 'connector_exit' && c.nodeIndex === ride.lastStep + 1);
      add({
        kind: 'connector',
        text: `Take ${CONNECTOR_NAME[ride.type]} ${(toFloor?.order ?? 0) > (fromFloor?.order ?? 0) ? 'up' : 'down'} to ${toFloor?.name ?? getNode(graph, last.to).floor}`,
        endsAtCheckpoint: exit?.index ?? checkpoint.index,
      });
    } else {
      const entrance = getNode(graph, checkpoint.nodeId);
      const toPlace = { x: destination.x - entrance.x, y: destination.y - entrance.y };
      const side = before !== null && steps[at - 1]?.type === 'WALK' ? sideOf(before, toPlace) : 'ahead';
      add({
        kind: 'arrival',
        text: side === 'ahead' ? `Arrived at ${destination.name}` : `${destination.name} is on your ${side}`,
        endsAtCheckpoint: checkpoint.index,
      });
    }
  }
  return instructions;
}
