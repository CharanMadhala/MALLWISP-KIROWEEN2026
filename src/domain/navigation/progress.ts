import { insertFacilityStop, minutesRoundedUp, planRoute, roundDistanceM, shortestPaths } from '../routing';
import type { Graph, Preference, PlanError, PlanResult, Route, RouteRequest } from '../routing';
import { MAX_FACILITY_STOPS } from './types';
import type { FacilityOption, NavProgress, NavResult, NavStep, NavView } from './types';

const NOT_REACHABLE = 'No walkable route was found from here, so your route was left as it was. Try another position or store.';

function describeError(error: PlanError): string {
  switch (error.code) {
    case 'no_facility':
      return 'There is no stop of that kind in the demo data.';
    case 'too_many_stops':
      return 'There are too many stops on the route. Skip one first.';
    case 'unknown_start':
    case 'unknown_stop':
      return 'Part of your saved progress is not on the map any more.';
    default:
      return NOT_REACHABLE;
  }
}

/** Facility stops are extra: the store limit stays 8, and `addFacilityStop` caps the extras. */
function request(startNodeId: string, preference: Preference, order: readonly string[]): RouteRequest {
  return { startNodeId, stopIds: order, preference, order: 'manual', extraStops: MAX_FACILITY_STOPS };
}

/** Plans the route from the anchor over the stored order. The order is manual, so the route is always the same. */
export function deriveRoute(graph: Graph, progress: NavProgress, preference: Preference): PlanResult {
  return planRoute(graph, request(progress.anchorNodeId, preference, progress.order));
}

/** True when every id in the stored progress still exists in the data. Stored data is untrusted. */
export function progressMatchesData(graph: Graph, progress: NavProgress): boolean {
  const places = [...progress.order, ...progress.reachedStopIds, ...progress.skippedStopIds, ...progress.facilityStopIds];
  if (progress.arrivedStopId !== null && !graph.places.has(progress.arrivedStopId)) return false;
  return graph.nodeIndex.has(progress.anchorNodeId) && places.every((id) => graph.places.has(id)) && new Set(progress.order).size === progress.order.length;
}

function flatten(route: Route, anchorFloor: string): NavStep[] {
  const steps: NavStep[] = [];
  let floor = anchorFloor;
  route.legs.forEach((leg, legIndex) => {
    for (const instruction of leg.instructions) {
      const checkpoint = leg.checkpoints.find((c) => c.index === instruction.endsAtCheckpoint);
      if (checkpoint === undefined) continue;
      const step: NavStep = {
        index: steps.length,
        legIndex,
        stopId: leg.stopId,
        kind: instruction.kind,
        text: instruction.text,
        checkpointNodeId: checkpoint.nodeId,
        floorId: checkpoint.floorId,
        fromFloorId: floor,
        confirmFloorChange: checkpoint.confirmFloorChange === true,
        // Reaching the destination checkpoint is the arrival, even when the step is the walk that leads to it.
        isArrival: checkpoint.kind === 'destination',
      };
      if (instruction.distanceM !== undefined) step.distanceM = instruction.distanceM;
      steps.push(step);
      floor = checkpoint.floorId;
    }
  });
  return steps;
}

function sumSteps(steps: readonly { lengthM: number; timeMs: number }[]): { distanceM: number; timeMs: number } {
  return steps.reduce((total, step) => ({ distanceM: total.distanceM + step.lengthM, timeMs: total.timeMs + step.timeMs }), { distanceM: 0, timeMs: 0 });
}

function remainingTotals(route: Route, positionNodeIndex: number): { distanceM: number; minutes: number } {
  let distance = 0;
  let time = 0;
  route.legs.forEach((leg, legIndex) => {
    const walked = legIndex === 0 ? leg.steps.slice(positionNodeIndex) : leg.steps;
    for (const step of walked) {
      distance += step.lengthM;
      time += step.timeMs;
    }
  });
  return { distanceM: roundDistanceM(distance), minutes: minutesRoundedUp(time) };
}

/** Derives everything the screen shows from the stored progress. Fails when the progress no longer fits the data. */
export function deriveView(graph: Graph, progress: NavProgress, preference: Preference): NavResult<{ view: NavView }> {
  if (!progressMatchesData(graph, progress)) return { ok: false, message: 'Your saved navigation does not match the mall data any more.' };
  const planned = deriveRoute(graph, progress, preference);
  if (!planned.ok) return { ok: false, message: describeError(planned.error) };
  const { route } = planned;
  const anchorNode = graph.nodes[graph.nodeIndex.get(progress.anchorNodeId) ?? -1];
  if (anchorNode === undefined) return { ok: false, message: 'Your saved navigation does not match the mall data any more.' };
  const steps = flatten(route, anchorNode.floor);
  const leg0Count = route.legs[0]?.instructions.length ?? 0;
  const confirmed = progress.confirmedCheckpoints;
  if (route.legs.length > 0 && confirmed >= leg0Count) return { ok: false, message: 'Your saved navigation does not match the mall data any more.' };

  const lastConfirmed = confirmed === 0 ? undefined : steps[confirmed - 1];
  const positionNodeId = lastConfirmed?.checkpointNodeId ?? progress.anchorNodeId;
  const positionNode = graph.nodes[graph.nodeIndex.get(positionNodeId) ?? -1];
  if (positionNode === undefined) return { ok: false, message: 'Your saved navigation does not match the mall data any more.' };
  const leg0 = route.legs[0];
  const positionIndex = lastConfirmed === undefined ? 0 : (leg0?.checkpoints.find((c) => c.nodeId === lastConfirmed.checkpointNodeId)?.nodeIndex ?? 0);
  const current = steps[confirmed];
  return {
    ok: true,
    view: {
      route,
      steps,
      current,
      positionNodeId,
      positionFloorId: positionNode.floor,
      nextStopId: route.stopIds[0],
      remaining: remainingTotals(route, positionIndex),
      instructionAcknowledged: current !== undefined && progress.instructionsDone > confirmed,
      walkedSinceAnchor: sumSteps(leg0?.steps.slice(0, positionIndex) ?? []),
      finished: route.legs.length === 0,
    },
  };
}

/** Starts navigation over the stops in the order the route summary showed. */
export function startNavigation(graph: Graph, startNodeId: string, orderedStopIds: readonly string[], preference: Preference): NavResult<{ progress: NavProgress }> {
  const progress: NavProgress = {
    anchorNodeId: startNodeId,
    order: [...orderedStopIds],
    confirmedCheckpoints: 0,
    instructionsDone: 0,
    reachedStopIds: [],
    skippedStopIds: [],
    facilityStopIds: [],
    arrivedStopId: null,
    purchasedItemIds: [],
    purchasedAt: {},
    doneStoreIds: [],
    walkedM: 0,
    walkedMs: 0,
    exiting: false,
  };
  const check = deriveView(graph, progress, preference);
  return check.ok ? { ok: true, progress } : check;
}

/** "I've completed this instruction". Does not move the position. Safe to repeat. */
export function confirmInstruction(progress: NavProgress, expectedIndex: number): NavProgress {
  if (progress.confirmedCheckpoints !== expectedIndex) return progress;
  return { ...progress, instructionsDone: expectedIndex + 1 };
}

/**
 * "I've reached the checkpoint". Moves the position to the checkpoint. Reaching a destination marks the stop reached
 * and plans the rest from there. `expectedIndex` makes a double tap harmless.
 */
export function confirmCheckpoint(graph: Graph, progress: NavProgress, preference: Preference, expectedIndex: number): NavResult<{ progress: NavProgress }> {
  if (progress.confirmedCheckpoints !== expectedIndex) return { ok: true, progress };
  const derived = deriveView(graph, progress, preference);
  if (!derived.ok) return derived;
  const step = derived.view.current;
  if (step === undefined) return { ok: true, progress };
  if (!step.isArrival) {
    return { ok: true, progress: { ...progress, confirmedCheckpoints: expectedIndex + 1, instructionsDone: expectedIndex + 1 } };
  }
  const leg = sumSteps(derived.view.route.legs[0]?.steps ?? []);
  return {
    ok: true,
    progress: {
      ...progress,
      walkedM: progress.walkedM + leg.distanceM,
      walkedMs: progress.walkedMs + leg.timeMs,
      anchorNodeId: step.checkpointNodeId,
      order: progress.order.filter((id) => id !== step.stopId),
      confirmedCheckpoints: 0,
      instructionsDone: 0,
      reachedStopIds: [...progress.reachedStopIds, step.stopId],
      arrivedStopId: step.stopId,
    },
  };
}

export function continueAfterArrival(progress: NavProgress): NavProgress {
  return progress.arrivedStopId === null ? progress : { ...progress, arrivedStopId: null };
}

/** Re-plans from the confirmed position with a new order. Returns the prior progress untouched on failure. */
function replan(
  graph: Graph,
  progress: NavProgress,
  preference: Preference,
  patch: Partial<NavProgress>,
  positionNodeId: string,
  extraWalk: { distanceM: number; timeMs: number } = { distanceM: 0, timeMs: 0 },
): NavResult<{ progress: NavProgress }> {
  // Keep the walking already confirmed since the last anchor, so the summary counts it.
  const before = deriveView(graph, progress, preference);
  const confirmed = before.ok ? before.view.walkedSinceAnchor : { distanceM: 0, timeMs: 0 };
  const walked = { distanceM: confirmed.distanceM + extraWalk.distanceM, timeMs: confirmed.timeMs + extraWalk.timeMs };
  const next: NavProgress = {
    ...progress,
    ...patch,
    walkedM: progress.walkedM + walked.distanceM,
    walkedMs: progress.walkedMs + walked.timeMs,
    anchorNodeId: positionNodeId,
    confirmedCheckpoints: 0,
    instructionsDone: 0,
    arrivedStopId: null,
  };
  const check = deriveView(graph, next, preference);
  return check.ok ? { ok: true, progress: next } : check;
}

function position(graph: Graph, progress: NavProgress, preference: Preference): NavResult<{ nodeId: string }> {
  const derived = deriveView(graph, progress, preference);
  return derived.ok ? { ok: true, nodeId: derived.view.positionNodeId } : derived;
}

/** Removes a stop (the next one by default) and plans the rest from the confirmed position. */
export function skipStop(graph: Graph, progress: NavProgress, preference: Preference, stopId?: string): NavResult<{ progress: NavProgress }> {
  const target = stopId ?? progress.order[0];
  if (target === undefined || !progress.order.includes(target)) return { ok: true, progress };
  const at = position(graph, progress, preference);
  if (!at.ok) return at;
  const skipped = progress.facilityStopIds.includes(target) ? progress.skippedStopIds : [...progress.skippedStopIds, target];
  return replan(graph, progress, preference, { order: progress.order.filter((id) => id !== target), skippedStopIds: skipped }, at.nodeId);
}

/** Makes one remaining stop the next one. The other stops keep their order. */
export function changeNext(graph: Graph, progress: NavProgress, preference: Preference, stopId: string): NavResult<{ progress: NavProgress }> {
  if (!progress.order.includes(stopId)) return { ok: false, message: 'That stop is not on your route.' };
  const at = position(graph, progress, preference);
  if (!at.ok) return at;
  return replan(graph, progress, preference, { order: [stopId, ...progress.order.filter((id) => id !== stopId)] }, at.nodeId);
}

/**
 * Adds a facility stop as the very next stop (S11, owner choice), choosing the instance that adds the least time there.
 * The other stops keep their order.
 */
export function addFacilityStop(
  graph: Graph,
  progress: NavProgress,
  preference: Preference,
  facilityType: string,
): NavResult<{ progress: NavProgress; facilityId: string; addedMinutes: number }> {
  const open = progress.order.filter((id) => progress.facilityStopIds.includes(id));
  if (open.length >= MAX_FACILITY_STOPS) return { ok: false, message: `You can add up to ${String(MAX_FACILITY_STOPS)} extra stops. Reach or skip one first.` };
  const at = position(graph, progress, preference);
  if (!at.ok) return at;
  const inserted = insertFacilityStop(graph, request(at.nodeId, preference, progress.order), facilityType, { position: 'next' });
  if (!inserted.ok) return { ok: false, message: describeError(inserted.error) };
  if (progress.order.includes(inserted.facilityId)) return { ok: false, message: 'That stop is already on your route.' };
  const next = replan(
    graph,
    progress,
    preference,
    { order: inserted.route.stopIds, facilityStopIds: progress.facilityStopIds.includes(inserted.facilityId) ? progress.facilityStopIds : [...progress.facilityStopIds, inserted.facilityId] },
    at.nodeId,
  );
  if (!next.ok) return next;
  return { ok: true, progress: next.progress, facilityId: inserted.facilityId, addedMinutes: Math.max(1, minutesRoundedUp(inserted.addedCostMs)) };
}

/**
 * S12: the extra walking time each place would add as the very next stop, in whole minutes (at least 1).
 * A place that cannot be reached, is not a place, or is already on the route is left out.
 */
export function placeStopMinutes(graph: Graph, progress: NavProgress, preference: Preference, placeIds: readonly string[]): Record<string, number> {
  const at = position(graph, progress, preference);
  if (!at.ok) return {};
  const base = planRoute(graph, request(at.nodeId, preference, progress.order));
  if (!base.ok) return {};
  const minutes: Record<string, number> = {};
  for (const id of placeIds) {
    if (!graph.places.has(id) || progress.order.includes(id)) continue;
    const planned = planRoute(graph, request(at.nodeId, preference, [id, ...progress.order]));
    if (planned.ok) minutes[id] = Math.max(1, minutesRoundedUp(planned.route.totalCostMs - base.route.totalCostMs));
  }
  return minutes;
}

/**
 * S12: adds one chosen place (a restaurant) as the very next stop. Like a facility stop it is an extra: it does not
 * open a store checklist and does not count towards the store limit. The other stops keep their order.
 */
export function addPlaceStop(
  graph: Graph,
  progress: NavProgress,
  preference: Preference,
  placeId: string,
): NavResult<{ progress: NavProgress; facilityId: string; addedMinutes: number }> {
  if (!graph.places.has(placeId)) return { ok: false, message: 'That place is not in the demo data.' };
  if (progress.order.includes(placeId)) return { ok: false, message: 'That stop is already on your route.' };
  const open = progress.order.filter((id) => progress.facilityStopIds.includes(id));
  if (open.length >= MAX_FACILITY_STOPS) return { ok: false, message: `You can add up to ${String(MAX_FACILITY_STOPS)} extra stops. Reach or skip one first.` };
  const at = position(graph, progress, preference);
  if (!at.ok) return at;
  const added = placeStopMinutes(graph, progress, preference, [placeId])[placeId];
  if (added === undefined) return { ok: false, message: NOT_REACHABLE };
  const next = replan(
    graph,
    progress,
    preference,
    { order: [placeId, ...progress.order], facilityStopIds: progress.facilityStopIds.includes(placeId) ? progress.facilityStopIds : [...progress.facilityStopIds, placeId] },
    at.nodeId,
  );
  if (!next.ok) return next;
  return { ok: true, progress: next.progress, facilityId: placeId, addedMinutes: added };
}

/**
 * "I'm somewhere else": plans the remaining stops from a newly confirmed node.
 * With `reoptimise` the stops are re-ordered for the new position; otherwise the shopper's order is kept.
 */
export function relocate(graph: Graph, progress: NavProgress, preference: Preference, nodeId: string, reoptimise: boolean): NavResult<{ progress: NavProgress }> {
  if (!graph.nodeIndex.has(nodeId)) return { ok: false, message: 'That position is not on the map.' };
  let order = progress.order;
  if (reoptimise && order.length > 1) {
    const planned = planRoute(graph, { ...request(nodeId, preference, order), order: 'optimise' });
    if (!planned.ok) return { ok: false, message: describeError(planned.error) };
    order = planned.route.stopIds;
  }
  return replan(graph, progress, preference, { order }, nodeId, walkBetween(graph, progress, preference, nodeId));
}

/**
 * The shortest walk from the last confirmed position to a newly confirmed one. Both ends are positions the shopper
 * confirmed, so nothing is guessed; it is a lower bound because the shopper may have walked further. It is zero when
 * no walkable path exists, so a relocation never fails because of it.
 */
function walkBetween(graph: Graph, progress: NavProgress, preference: Preference, toNodeId: string): { distanceM: number; timeMs: number } {
  const none = { distanceM: 0, timeMs: 0 };
  const at = position(graph, progress, preference);
  const from = at.ok ? graph.nodeIndex.get(at.nodeId) : undefined;
  const to = graph.nodeIndex.get(toNodeId);
  if (from === undefined || to === undefined || from === to) return none;
  const steps = shortestPaths(graph, from, [to], { preference }).pathTo(to);
  return steps === null ? none : sumSteps(steps);
}

const FACILITY_LABELS: Readonly<Record<string, string>> = {
  refreshments: 'Refreshments and food',
  washroom: 'Washroom',
  seating: 'Seating',
};

/** The facility types the data can offer as a stop. Entrances are not stops. */
export function facilityOptions(graph: Graph): FacilityOption[] {
  return [...graph.placesByFacilityType.entries()]
    .filter(([type, places]) => FACILITY_LABELS[type] !== undefined && places.length > 0)
    .map(([type, places]) => ({ type, label: FACILITY_LABELS[type] ?? type, count: places.length }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** A short place name for a node: the nearest named place on its floor within 20 m, else the floor. */
export function describeNode(graph: Graph, nodeId: string): string {
  const node = graph.nodes[graph.nodeIndex.get(nodeId) ?? -1];
  if (node === undefined) return 'an unknown place';
  let best: { name: string; d: number } | undefined;
  for (const place of graph.placeList) {
    if (place.floor !== node.floor) continue;
    const d = Math.hypot(place.x - node.x, place.y - node.y);
    if (best === undefined || d < best.d) best = { name: place.name, d };
  }
  const floorName = graph.floors.get(node.floor)?.name ?? node.floor;
  return best !== undefined && best.d <= 20 ? `near ${best.name}, ${floorName}` : floorName;
}

/** Ticks or unticks an item as bought. Reaching a store never does this on its own. */
/**
 * Ticks or unticks an item as bought. `storeId` records where it was bought (S12), so the item's other chosen stores
 * show "Already bought". Unticking is only possible at the store where it was ticked (or when no store was recorded).
 */
export function setPurchased(progress: NavProgress, itemId: string, bought: boolean, storeId?: string): NavProgress {
  const has = progress.purchasedItemIds.includes(itemId);
  if (bought === has) return progress;
  if (bought) {
    return {
      ...progress,
      purchasedItemIds: [...progress.purchasedItemIds, itemId],
      purchasedAt: storeId === undefined ? progress.purchasedAt : { ...progress.purchasedAt, [itemId]: storeId },
    };
  }
  const where = progress.purchasedAt[itemId];
  if (where !== undefined && storeId !== undefined && where !== storeId) return progress;
  return {
    ...progress,
    purchasedItemIds: progress.purchasedItemIds.filter((id) => id !== itemId),
    purchasedAt: Object.fromEntries(Object.entries(progress.purchasedAt).filter(([id]) => id !== itemId)),
  };
}

/** Marks or unmarks "Store visit complete". Independent of the purchases. */
export function setStoreDone(progress: NavProgress, storeId: string, done: boolean): NavProgress {
  const has = progress.doneStoreIds.includes(storeId);
  if (done === has) return progress;
  return { ...progress, doneStoreIds: done ? [...progress.doneStoreIds, storeId] : progress.doneStoreIds.filter((id) => id !== storeId) };
}

/**
 * "Guide me to an exit": picks the nearest entrance (never a fire exit: those are not places in the graph) by walking
 * time from the confirmed position and plans the rest of the trip as that one stop. Fails when no entrance can be reached.
 */
export function guideToExit(graph: Graph, progress: NavProgress, preference: Preference): NavResult<{ progress: NavProgress; exitId: string }> {
  const at = position(graph, progress, preference);
  if (!at.ok) return at;
  let best: { id: string; cost: number } | undefined;
  for (const entrance of graph.placesByFacilityType.get('entrance') ?? []) {
    const planned = planRoute(graph, request(at.nodeId, preference, [entrance.id]));
    if (planned.ok && (best === undefined || planned.route.totalCostMs < best.cost)) best = { id: entrance.id, cost: planned.route.totalCostMs };
  }
  if (best === undefined) return { ok: false, message: 'No entrance can be reached from here in the demo data.' };
  // Stores left on the route are dropped from the plan, so they are marked skipped: the summary then lists them under "Still on your list".
  const dropped = progress.order.filter((id) => id !== best?.id && !progress.facilityStopIds.includes(id) && !progress.skippedStopIds.includes(id));
  const skippedStopIds = [...progress.skippedStopIds, ...dropped];
  const next = replan(graph, progress, preference, { order: [best.id], exiting: true, skippedStopIds }, at.nodeId);
  return next.ok ? { ok: true, progress: next.progress, exitId: best.id } : next;
}

/**
 * "Stop N of M" for a store: counts only stores on the trip (reached plus still ahead). Skipped stops, facility stops and
 * the exit are not stops of the shopping route, so they never move N or M. N is 0 when the store is not on the route.
 */
export function storePosition(graph: Graph, progress: NavProgress, storeId: string): { index: number; total: number } {
  const isStore = (id: string) => graph.places.get(id)?.kind === 'store' && !progress.facilityStopIds.includes(id) && !progress.skippedStopIds.includes(id);
  const routed = [...progress.reachedStopIds, ...progress.order].filter(isStore);
  return { index: routed.indexOf(storeId) + 1, total: routed.length };
}
