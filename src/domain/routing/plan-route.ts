import { compareStrings } from './build-graph';
import { extractCheckpoints } from './checkpoints';
import { ROUTING_CONFIG } from './config';
import { minutesRoundedUp, roundDistanceM } from './format';
import { findRides, getNode, getPlace, getRank } from './graph-utils';
import { buildInstructions } from './instructions';
import { shortestPaths } from './shortest-path';
import type { SearchOptions, SearchResult } from './shortest-path';
import { orderStops } from './stop-order';
import type {
  ConnectorUse,
  Graph,
  InsertFacilityResult,
  Leg,
  PathStep,
  PlanError,
  PlanResult,
  Route,
  RouteRequest,
  SkippedStop,
} from './types';

const fail = (error: PlanError): { ok: false; error: PlanError } => ({ ok: false, error });

function searchOptions(request: RouteRequest): SearchOptions {
  return request.forbid === undefined
    ? { preference: request.preference }
    : { preference: request.preference, forbid: request.forbid };
}

function makeLeg(graph: Graph, stopId: string, fromNodeId: string, steps: PathStep[]): Leg {
  const place = getPlace(graph, stopId);
  const checkpoints = extractCheckpoints(graph, fromNodeId, steps);
  return {
    stopId,
    fromNodeId,
    toNodeId: place.nodeId,
    steps,
    costMs: steps.reduce((sum, s) => sum + s.costMs, 0),
    timeMs: steps.reduce((sum, s) => sum + s.timeMs, 0),
    distanceM: steps.reduce((sum, s) => sum + s.lengthM, 0),
    checkpoints,
    instructions: buildInstructions(graph, fromNodeId, steps, checkpoints, place),
  };
}

function connectorsUsed(graph: Graph, legs: readonly Leg[]): ConnectorUse[] {
  const used: ConnectorUse[] = [];
  legs.forEach((leg, legIndex) => {
    for (const ride of findRides(leg.steps)) {
      const first = leg.steps[ride.firstStep];
      const last = leg.steps[ride.lastStep];
      if (first === undefined || last === undefined) continue;
      used.push({
        type: ride.type,
        fromFloorId: getNode(graph, first.from).floor,
        toFloorId: getNode(graph, last.to).floor,
        legIndex,
      });
    }
  });
  return used;
}

function makeRoute(
  graph: Graph,
  startNodeId: string,
  legs: Leg[],
  skippedStops: SkippedStop[],
): Route {
  const totalCostMs = legs.reduce((sum, l) => sum + l.costMs, 0);
  const totalTimeMs = legs.reduce((sum, l) => sum + l.timeMs, 0);
  const totalDistanceM = legs.reduce((sum, l) => sum + l.distanceM, 0);
  return {
    startNodeId,
    stopIds: legs.map((l) => l.stopId),
    legs,
    skippedStops,
    connectorsUsed: connectorsUsed(graph, legs),
    totalCostMs,
    totalTimeMs,
    totalDistanceM,
    displayedDistanceM: roundDistanceM(totalDistanceM),
    displayedMinutes: minutesRoundedUp(totalTimeMs),
  };
}

function unreachableError(skipped: readonly SkippedStop[]): PlanError {
  return { code: 'unreachable', stopIds: skipped.map((s) => s.stopId), nodeIds: skipped.map((s) => s.nodeId) };
}

/** Plans an ordered multi-floor route. Errors are returned as values. */
export function planRoute(graph: Graph, request: RouteRequest): PlanResult {
  const startRank = graph.nodeIndex.get(request.startNodeId);
  if (startRank === undefined) return fail({ code: 'unknown_start', nodeId: request.startNodeId });

  const ids = [...new Set(request.stopIds)];
  for (const id of ids) {
    if (!graph.places.has(id)) return fail({ code: 'unknown_stop', stopId: id });
  }
  const maxStops = ROUTING_CONFIG.maxStops + Math.max(0, request.extraStops ?? 0);
  if (ids.length > maxStops) {
    return fail({ code: 'too_many_stops', count: ids.length, max: maxStops });
  }

  const options = searchOptions(request);
  const placeNode = (id: string): string => getPlace(graph, id).nodeId;
  const rankOf = (id: string): number => getRank(graph, placeNode(id));

  const legs: Leg[] = [];
  const skipped: SkippedStop[] = [];

  if (request.order === 'manual') {
    let currentId = request.startNodeId;
    let currentRank = startRank;
    for (const id of ids) {
      const target = rankOf(id);
      const result = shortestPaths(graph, currentRank, [target], options);
      const steps = result.pathTo(target);
      if (steps === null) {
        skipped.push({ stopId: id, nodeId: placeNode(id) });
        continue;
      }
      legs.push(makeLeg(graph, id, currentId, steps));
      currentId = placeNode(id);
      currentRank = target;
    }
  } else {
    const sorted = [...ids].sort(compareStrings);
    const fromStart = shortestPaths(graph, startRank, sorted.map(rankOf), options);
    const reachable: string[] = [];
    for (const id of sorted) {
      if (fromStart.costMs(rankOf(id)) === Infinity) skipped.push({ stopId: id, nodeId: placeNode(id) });
      else reachable.push(id);
    }
    if (skipped.length > 0 && request.allowPartial !== true) return fail(unreachableError(skipped));

    const ranks = reachable.map(rankOf);
    const searches: SearchResult[] = ranks.map((r) => shortestPaths(graph, r, ranks, options));
    const startCosts = ranks.map((r) => fromStart.costMs(r));
    const costs = searches.map((s) => ranks.map((r) => s.costMs(r)));
    const best = orderStops(startCosts, costs);
    if (best === null) return fail({ code: 'no_feasible_order' });

    let currentId = request.startNodeId;
    let previous = -1;
    for (const index of best.order) {
      const id = reachable[index];
      const target = ranks[index];
      if (id === undefined || target === undefined) continue;
      const source = previous === -1 ? fromStart : searches[previous];
      const steps = source?.pathTo(target) ?? null;
      if (steps === null) return fail({ code: 'no_feasible_order' });
      legs.push(makeLeg(graph, id, currentId, steps));
      currentId = placeNode(id);
      previous = index;
    }
  }

  if (skipped.length > 0 && request.allowPartial !== true) return fail(unreachableError(skipped));
  return { ok: true, route: makeRoute(graph, request.startNodeId, legs, skipped) };
}

/** Recomputes the remaining route from a newly confirmed start node. */
export function rerouteFrom(
  graph: Graph,
  previousRequest: RouteRequest,
  newStartNodeId: string,
  remainingStopIds: readonly string[],
): PlanResult {
  return planRoute(graph, { ...previousRequest, startNodeId: newStartNodeId, stopIds: remainingStopIds });
}

/** Where a facility stop may go: anywhere (cheapest insertion, the default) or as the very next stop (S11). */
export type FacilityPosition = 'cheapest' | 'next';

/**
 * Inserts the cheapest instance of a facility type. With position: 'cheapest' it goes at the cheapest position;
 * with 'next' it becomes the first stop and the instance that adds the least time there is chosen.
 */
export function insertFacilityStop(
  graph: Graph,
  request: RouteRequest,
  facilityType: string,
  placement: { position?: FacilityPosition } = {},
): InsertFacilityResult {
  const instances = graph.placesByFacilityType.get(facilityType) ?? [];
  if (instances.length === 0) return fail({ code: 'no_facility', facilityType });

  const planned = planRoute(graph, request);
  if (!planned.ok) return planned;
  const { route } = planned;
  const options = searchOptions(request);

  const waypoints = [getRank(graph, route.startNodeId), ...route.legs.map((l) => getRank(graph, l.toNodeId))];
  const facilityRanks = instances.map((p) => getRank(graph, p.nodeId));
  const toFacility = waypoints.map((w) => shortestPaths(graph, w, facilityRanks, options));
  const fromFacility = facilityRanks.map((f) => shortestPaths(graph, f, waypoints, options));

  let best: { added: number; position: number; index: number } | null = null;
  const lastPosition = placement.position === 'next' ? 1 : waypoints.length;
  for (let position = 0; position < lastPosition; position += 1) {
    const a = waypoints[position];
    const b = waypoints[position + 1];
    for (let index = 0; index < instances.length; index += 1) {
      const f = facilityRanks[index];
      if (a === undefined || f === undefined) continue;
      const into = toFacility[position]?.costMs(f) ?? Infinity;
      let added = into;
      if (b !== undefined) {
        const out = fromFacility[index]?.costMs(b) ?? Infinity;
        added = into + out - (route.legs[position]?.costMs ?? Infinity);
      }
      if (Number.isFinite(added) && (best === null || added < best.added)) best = { added, position, index };
    }
  }

  const chosen = best === null ? undefined : instances[best.index];
  if (best === null || chosen === undefined) {
    return fail({ code: 'unreachable', stopIds: instances.map((p) => p.id), nodeIds: instances.map((p) => p.nodeId) });
  }

  const stopIds = [...route.stopIds];
  stopIds.splice(best.position, 0, chosen.id);
  const replanned = planRoute(graph, { ...request, order: 'manual', stopIds });
  if (!replanned.ok) return replanned;
  return {
    ok: true,
    route: { ...replanned.route, skippedStops: route.skippedStops },
    facilityId: chosen.id,
    position: best.position,
    addedCostMs: best.added,
  };
}
