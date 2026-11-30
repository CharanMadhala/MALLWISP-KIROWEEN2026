import type { Graph, NodeData, PathStep, PlaceData, StepType } from './types';

/** Looks up a node that must exist. Throws only for a broken internal invariant. */
export function getNode(graph: Graph, id: string): NodeData {
  const rank = graph.nodeIndex.get(id);
  const node = rank === undefined ? undefined : graph.nodes[rank];
  if (node === undefined) throw new Error(`Routing invariant broken: unknown node ${id}`);
  return node;
}

export function getPlace(graph: Graph, id: string): PlaceData {
  const place = graph.places.get(id);
  if (place === undefined) throw new Error(`Routing invariant broken: unknown place ${id}`);
  return place;
}

export function getRank(graph: Graph, id: string): number {
  const rank = graph.nodeIndex.get(id);
  if (rank === undefined) throw new Error(`Routing invariant broken: unknown node ${id}`);
  return rank;
}

export interface Ride {
  type: Exclude<StepType, 'WALK'>;
  /** Index of the first connector step. */
  firstStep: number;
  /** Index of the last connector step. */
  lastStep: number;
}

/** A ride is a maximal run of connector steps of one type. */
export function findRides(steps: readonly PathStep[]): Ride[] {
  const rides: Ride[] = [];
  steps.forEach((step, i) => {
    if (step.type === 'WALK') return;
    const last = rides[rides.length - 1];
    if (last !== undefined && last.lastStep === i - 1 && last.type === step.type) last.lastStep = i;
    else rides.push({ type: step.type, firstStep: i, lastStep: i });
  });
  return rides;
}
