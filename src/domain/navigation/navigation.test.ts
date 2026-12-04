import { describe, expect, it } from 'vitest';

import { buildGraph, shortestPaths } from '../routing';
import type { Graph, GraphData } from '../routing';
import {
  addFacilityStop,
  addPlaceStop,
  placeStopMinutes,
  changeNext,
  confirmCheckpoint,
  confirmInstruction,
  continueAfterArrival,
  deriveView,
  describeNode,
  facilityOptions,
  guideToExit,
  progressMatchesData,
  relocate,
  setPurchased,
  setStoreDone,
  skipStop,
  startNavigation,
  storePosition,
} from './index';
import type { NavProgress } from './index';

const graphFiles = import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' });
const landmarkFiles = import.meta.glob<{ landmarks: { id: string; nodeId: string }[] }>('/data/mall/hollow-moon/landmarks.json', {
  eager: true,
  import: 'default',
});

function load(): Graph {
  const data = Object.values(graphFiles)[0];
  if (data === undefined) throw new Error('graph.json missing');
  const built = buildGraph(structuredClone(data));
  if (!built.ok) throw new Error('graph.json rejected');
  return built.graph;
}

const graph = load();
const landmarks = Object.values(landmarkFiles)[0]?.landmarks ?? [];
const START = landmarks.find((l) => l.id === 'LM-LGF-P-B12')?.nodeId ?? 'LGF-N010';
const STOPS = ['ST-FF-001', 'ST-FF-007', 'ST-SF-001'];

function begin(order: string[] = STOPS): NavProgress {
  const started = startNavigation(graph, START, order, 'escalator');
  if (!started.ok) throw new Error(started.message);
  return started.progress;
}

function view(progress: NavProgress) {
  const derived = deriveView(graph, progress, 'escalator');
  if (!derived.ok) throw new Error(derived.message);
  return derived.view;
}

/** Confirms checkpoints until the first stop is reached. */
function reachFirstStop(progress: NavProgress): NavProgress {
  let current = progress;
  for (let guard = 0; guard < 60 && current.arrivedStopId === null; guard += 1) {
    const next = confirmCheckpoint(graph, current, 'escalator', current.confirmedCheckpoints);
    if (!next.ok) throw new Error(next.message);
    current = next.progress;
  }
  return current;
}

describe('start and view', () => {
  it('derives a multi-floor route with a current instruction at the confirmed start', () => {
    const progress = begin();
    const v = view(progress);
    expect(v.positionNodeId).toBe(START);
    expect(v.current?.text).toBeTruthy();
    expect(v.steps.length).toBeGreaterThan(3);
    expect(v.steps.some((s) => s.kind === 'connector')).toBe(true);
    expect(v.nextStopId).toBe(STOPS[0]);
    expect(v.remaining.minutes).toBeGreaterThan(0);
    expect(v.finished).toBe(false);
  });

  it('rejects a start that is not on the map', () => {
    expect(startNavigation(graph, 'LGF-N999', STOPS, 'escalator').ok).toBe(false);
  });

  it('plans a trip that starts at a store entrance without failing', () => {
    const place = graph.places.get('ST-FF-001');
    const started = startNavigation(graph, place?.nodeId ?? '', STOPS, 'escalator');
    expect(started.ok).toBe(true);
  });
});

describe('instruction and arrival are distinct (FR2)', () => {
  it('completing an instruction never moves the position', () => {
    const progress = begin();
    const done = confirmInstruction(progress, 0);
    expect(done.instructionsDone).toBe(1);
    expect(done.confirmedCheckpoints).toBe(0);
    const v = view(done);
    expect(v.positionNodeId).toBe(START);
    expect(v.instructionAcknowledged).toBe(true);
  });

  it('reaching the checkpoint moves the position to that checkpoint and advances', () => {
    const progress = begin();
    const first = view(progress).current;
    const next = confirmCheckpoint(graph, progress, 'escalator', 0);
    if (!next.ok) throw new Error(next.message);
    expect(next.progress.confirmedCheckpoints).toBe(1);
    const v = view(next.progress);
    expect(v.positionNodeId).toBe(first?.checkpointNodeId);
    expect(v.instructionAcknowledged).toBe(false);
  });

  it('is idempotent: a repeated tap with the same index changes nothing', () => {
    const progress = begin();
    const once = confirmCheckpoint(graph, progress, 'escalator', 0);
    if (!once.ok) throw new Error(once.message);
    const twice = confirmCheckpoint(graph, once.progress, 'escalator', 0);
    if (!twice.ok) throw new Error(twice.message);
    expect(twice.progress).toEqual(once.progress);
    expect(confirmInstruction(once.progress, 0)).toBe(once.progress);
  });

  it('reaching a destination marks the stop reached, plans on from there and shows the arrival', () => {
    const arrived = reachFirstStop(begin());
    expect(arrived.arrivedStopId).toBe(STOPS[0]);
    expect(arrived.reachedStopIds).toEqual([STOPS[0]]);
    expect(arrived.order).toEqual(STOPS.slice(1));
    expect(arrived.confirmedCheckpoints).toBe(0);
    expect(arrived.anchorNodeId).toBe(graph.places.get(STOPS[0] ?? '')?.nodeId);
    expect(continueAfterArrival(arrived).arrivedStopId).toBeNull();
  });

  it('finishes when every stop is reached', () => {
    let progress = begin(['ST-FF-001']);
    progress = reachFirstStop(progress);
    expect(view(progress).finished).toBe(true);
    expect(view(progress).current).toBeUndefined();
  });

  it('marks floor-change checkpoints for confirmation', () => {
    const v = view(begin());
    const connector = v.steps.find((s) => s.kind === 'connector');
    expect(connector?.confirmFloorChange).toBe(true);
    expect(connector?.floorId).not.toBe(connector?.fromFloorId);
  });
});

describe('arrival at the destination checkpoint', () => {
  it('treats reaching the walk that ends at the destination as the arrival (no second press)', () => {
    const progress = begin(['ST-FF-001']);
    const steps = view(progress).steps;
    const arrivals = steps.filter((s) => s.isArrival);
    expect(arrivals.length).toBeGreaterThanOrEqual(1);
    // The first step that ends at the destination checkpoint is already an arrival.
    const first = steps.find((s) => s.isArrival);
    const reachedAt = first === undefined ? -1 : steps.indexOf(first);
    expect(reachedAt).toBeGreaterThanOrEqual(0);
    let current = progress;
    for (let n = 0; n < reachedAt; n += 1) {
      const next = confirmCheckpoint(graph, current, 'escalator', current.confirmedCheckpoints);
      if (!next.ok) throw new Error(next.message);
      current = next.progress;
    }
    expect(current.arrivedStopId).toBeNull();
    const last = confirmCheckpoint(graph, current, 'escalator', current.confirmedCheckpoints);
    if (!last.ok) throw new Error(last.message);
    expect(last.progress.arrivedStopId).toBe('ST-FF-001');
  });
});

describe('route changes', () => {
  it('skips the next stop and plans the rest from the confirmed position', () => {
    const progress = begin();
    const moved = confirmCheckpoint(graph, progress, 'escalator', 0);
    if (!moved.ok) throw new Error(moved.message);
    const skipped = skipStop(graph, moved.progress, 'escalator');
    if (!skipped.ok) throw new Error(skipped.message);
    expect(skipped.progress.order).toEqual(STOPS.slice(1));
    expect(skipped.progress.skippedStopIds).toEqual([STOPS[0]]);
    expect(skipped.progress.anchorNodeId).toBe(view(moved.progress).positionNodeId);
    expect(skipped.progress.confirmedCheckpoints).toBe(0);
  });

  it('skipping the last stop leaves a finished trip', () => {
    const skipped = skipStop(graph, begin(['ST-FF-001']), 'escalator');
    if (!skipped.ok) throw new Error(skipped.message);
    expect(view(skipped.progress).finished).toBe(true);
  });

  it('changes the next destination and keeps the rest in order', () => {
    const changed = changeNext(graph, begin(), 'escalator', 'ST-SF-001');
    if (!changed.ok) throw new Error(changed.message);
    expect(changed.progress.order).toEqual(['ST-SF-001', 'ST-FF-001', 'ST-FF-007']);
    expect(changeNext(graph, begin(), 'escalator', 'ST-LGF-999').ok).toBe(false);
  });

  it('adds the cheapest facility stop as an extra beyond the store limit', () => {
    const added = addFacilityStop(graph, begin(), 'escalator', 'washroom');
    if (!added.ok) throw new Error(added.message);
    expect(added.progress.order).toHaveLength(STOPS.length + 1);
    // S11: the facility becomes the very next stop and the other stops keep their order.
    expect(added.progress.order[0]).toBe(added.facilityId);
    expect(added.progress.order.slice(1)).toEqual(begin().order);
    expect(added.progress.facilityStopIds).toEqual([added.facilityId]);
    expect(added.addedMinutes).toBeGreaterThanOrEqual(1);
    expect(deriveView(graph, added.progress, 'escalator').ok).toBe(true);
  });

  it('allows a facility stop on top of a full set of 8 stores', () => {
    const stores = [...graph.placeList].filter((p) => p.kind === 'store' && p.floor === 'FF').slice(0, 8).map((p) => p.id);
    expect(stores).toHaveLength(8);
    const added = addFacilityStop(graph, begin(stores), 'escalator', 'seating');
    expect(added.ok).toBe(true);
  });

  it('refuses an unknown facility type and caps extra stops', () => {
    expect(addFacilityStop(graph, begin(), 'escalator', 'spa').ok).toBe(false);
    let progress = begin();
    for (const type of ['washroom', 'seating', 'refreshments', 'washroom']) {
      const next = addFacilityStop(graph, progress, 'escalator', type);
      if (next.ok) progress = next.progress;
    }
    expect(progress.order.filter((id) => progress.facilityStopIds.includes(id)).length).toBeLessThanOrEqual(4);
  });

  it('relocates: plans the remaining stops from the new node, keeping or re-optimising the order', () => {
    const target = graph.places.get('ST-SF-001')?.nodeId ?? '';
    const kept = relocate(graph, begin(), 'escalator', target, false);
    if (!kept.ok) throw new Error(kept.message);
    expect(kept.progress.order).toEqual(STOPS);
    expect(kept.progress.anchorNodeId).toBe(target);
    const best = relocate(graph, begin(), 'escalator', target, true);
    if (!best.ok) throw new Error(best.message);
    expect(best.progress.order[0]).toBe('ST-SF-001');
    expect(relocate(graph, begin(), 'escalator', 'LGF-N999', false).ok).toBe(false);
  });

  it('reroutes in well under 100 ms', () => {
    const progress = begin();
    const t0 = performance.now();
    skipStop(graph, progress, 'escalator');
    expect(performance.now() - t0).toBeLessThan(100);
  });
});

describe('restore validation', () => {
  it('rejects stored ids that are not in the data', () => {
    const progress = begin();
    expect(progressMatchesData(graph, progress)).toBe(true);
    expect(progressMatchesData(graph, { ...progress, anchorNodeId: 'LGF-N999' })).toBe(false);
    expect(progressMatchesData(graph, { ...progress, order: ['ST-XX-999'] })).toBe(false);
    expect(progressMatchesData(graph, { ...progress, reachedStopIds: ['ST-XX-999'] })).toBe(false);
    expect(progressMatchesData(graph, { ...progress, order: ['ST-FF-001', 'ST-FF-001'] })).toBe(false);
    expect(deriveView(graph, { ...progress, anchorNodeId: 'LGF-N999' }, 'escalator').ok).toBe(false);
  });

  it('rejects a confirmed count past the end of the first leg', () => {
    expect(deriveView(graph, { ...begin(), confirmedCheckpoints: 500, instructionsDone: 500 }, 'escalator').ok).toBe(false);
  });
});

describe('helpers', () => {
  it('lists the facility types the data offers', () => {
    const types = facilityOptions(graph).map((o) => o.type);
    expect(types).toEqual(expect.arrayContaining(['refreshments', 'washroom', 'seating']));
    expect(types).not.toContain('entrance');
  });

  it('describes a position by a nearby place or the floor', () => {
    expect(describeNode(graph, START)).toMatch(/Lower Ground|near/);
    expect(describeNode(graph, 'XX-N000')).toBe('an unknown place');
  });
});

describe('checklist state (S8)', () => {
  it('ticks and unticks purchases and store visits independently, and repeating changes nothing', () => {
    const progress = begin();
    const bought = setPurchased(progress, 'item-1', true);
    expect(bought.purchasedItemIds).toEqual(['item-1']);
    expect(setPurchased(bought, 'item-1', true)).toBe(bought);
    expect(setPurchased(bought, 'item-1', false).purchasedItemIds).toEqual([]);
    const done = setStoreDone(bought, 'ST-FF-001', true);
    expect(done.doneStoreIds).toEqual(['ST-FF-001']);
    expect(done.purchasedItemIds).toEqual(['item-1']);
    expect(setStoreDone(done, 'ST-FF-001', false).doneStoreIds).toEqual([]);
  });

  it('reaching a store ticks nothing and marks nothing done', () => {
    const arrived = reachFirstStop(begin());
    expect(arrived.arrivedStopId).toBe(STOPS[0]);
    expect(arrived.purchasedItemIds).toEqual([]);
    expect(arrived.doneStoreIds).toEqual([]);
  });
});

describe('walking totals (S8)', () => {
  it('adds the leg to the totals on arrival and keeps them across a re-plan', () => {
    const arrived = reachFirstStop(begin());
    expect(arrived.walkedM).toBeGreaterThan(0);
    expect(arrived.walkedMs).toBeGreaterThan(0);
    const skipped = skipStop(graph, arrived, 'escalator');
    if (!skipped.ok) throw new Error(skipped.message);
    expect(skipped.progress.walkedM).toBe(arrived.walkedM);
  });

  it('counts the part of a leg already confirmed when the shopper re-plans mid-leg', () => {
    let current = begin();
    for (let guard = 0; guard < 20 && current.confirmedCheckpoints < 1; guard += 1) {
      const next = confirmCheckpoint(graph, current, 'escalator', current.confirmedCheckpoints);
      if (!next.ok) throw new Error(next.message);
      current = next.progress;
    }
    expect(current.confirmedCheckpoints).toBeGreaterThanOrEqual(1);
    const moved = changeNext(graph, current, 'escalator', STOPS[1] ?? '');
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.progress.walkedM).toBeGreaterThan(0);
  });
});

describe('walking totals after an abandoned leg (S10)', () => {
  const nodeOf = (id: string): string => graph.places.get(id)?.nodeId ?? '';

  it('relocating across floors adds the shortest walk between the two confirmed positions', () => {
    const progress = begin();
    const target = nodeOf('ST-SF-001');
    const moved = relocate(graph, progress, 'escalator', target, false);
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.progress.walkedM).toBeGreaterThan(0);
    expect(moved.progress.walkedMs).toBeGreaterThan(0);
    const from = graph.nodeIndex.get(progress.anchorNodeId) ?? -1;
    const to = graph.nodeIndex.get(target) ?? -1;
    const path = shortestPaths(graph, from, [to], { preference: 'escalator' }).pathTo(to) ?? [];
    expect(moved.progress.walkedM).toBeCloseTo(path.reduce((sum, step) => sum + step.lengthM, 0), 5);
    expect(path.some((step) => step.type !== 'WALK')).toBe(true);
  });

  it('relocating on one floor adds the corridor distance', () => {
    const target = nodeOf('ST-LGF-001');
    expect(graph.nodes[graph.nodeIndex.get(target) ?? -1]?.floor).toBe('LGF');
    const moved = relocate(graph, begin(), 'escalator', target, false);
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.progress.walkedM).toBeGreaterThan(0);
  });

  it('relocating to the same node adds nothing', () => {
    const moved = relocate(graph, begin(), 'escalator', START, false);
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.progress.walkedM).toBe(0);
    expect(moved.progress.walkedMs).toBe(0);
  });

  it('adds nothing, and does not fail, when the two positions are not connected', () => {
    const data = structuredClone(Object.values(graphFiles)[0]);
    if (data === undefined) throw new Error('graph.json missing');
    data.connectors = [];
    const built = buildGraph(data);
    if (!built.ok) throw new Error('graph rejected');
    const split = built.graph;
    const started = startNavigation(split, START, ['ST-LGF-001'], 'escalator');
    if (!started.ok) throw new Error(started.message);
    // Reach the only stop, so nothing is left to plan and the relocation stays valid on the split graph.
    let current = started.progress;
    for (let guard = 0; guard < 60 && current.arrivedStopId === null; guard += 1) {
      const next = confirmCheckpoint(split, current, 'escalator', current.confirmedCheckpoints);
      if (!next.ok) throw new Error(next.message);
      current = next.progress;
    }
    const before = current.walkedM;
    const upstairs = split.places.get('ST-SF-001')?.nodeId ?? '';
    const moved = relocate(split, current, 'escalator', upstairs, false);
    expect(moved.ok).toBe(true);
    if (moved.ok) expect(moved.progress.walkedM).toBe(before);
  });

  it('skip and change next count only the confirmed part, nothing estimated', () => {
    const skipped = skipStop(graph, begin(), 'escalator');
    if (!skipped.ok) throw new Error(skipped.message);
    expect(skipped.progress.walkedM).toBe(0);
    const changed = changeNext(graph, begin(), 'escalator', STOPS[1] ?? '');
    if (!changed.ok) throw new Error(changed.message);
    expect(changed.progress.walkedM).toBe(0);
  });

  it('adds the confirmed part and the walk to the new position together', () => {
    let current = begin();
    for (let guard = 0; guard < 20 && current.confirmedCheckpoints < 1; guard += 1) {
      const next = confirmCheckpoint(graph, current, 'escalator', current.confirmedCheckpoints);
      if (!next.ok) throw new Error(next.message);
      current = next.progress;
    }
    const confirmedOnly = changeNext(graph, current, 'escalator', STOPS[1] ?? '');
    const moved = relocate(graph, current, 'escalator', nodeOf('ST-SF-001'), false);
    if (!confirmedOnly.ok || !moved.ok) throw new Error('replan failed');
    expect(moved.progress.walkedM).toBeGreaterThan(confirmedOnly.progress.walkedM);
  });
});

describe('Guide me to an exit (S8)', () => {
  it('plans a route to the nearest entrance and flags the trip as exiting', () => {
    const arrived = reachFirstStop(begin());
    const result = guideToExit(graph, arrived, 'escalator');
    if (!result.ok) throw new Error(result.message);
    expect(result.progress.exiting).toBe(true);
    expect(result.progress.order).toEqual([result.exitId]);
    expect(graph.places.get(result.exitId)?.facilityType).toBe('entrance');
    expect(result.progress.reachedStopIds).toEqual(arrived.reachedStopIds);
    expect(deriveView(graph, result.progress, 'escalator').ok).toBe(true);
  });

  it('chooses the entrance with the smallest cost, and never a fire exit', () => {
    const arrived = reachFirstStop(begin());
    const result = guideToExit(graph, arrived, 'escalator');
    if (!result.ok) throw new Error(result.message);
    const chosen = deriveView(graph, result.progress, 'escalator');
    if (!chosen.ok) throw new Error(chosen.message);
    const entrances = graph.placesByFacilityType.get('entrance') ?? [];
    expect(entrances.length).toBeGreaterThan(1);
    for (const entrance of entrances) {
      const only: Graph = { ...graph, placesByFacilityType: new Map([['entrance', [entrance]]]) };
      const other = guideToExit(only, arrived, 'escalator');
      if (!other.ok) continue;
      const view = deriveView(graph, other.progress, 'escalator');
      if (view.ok) expect(chosen.view.route.totalCostMs).toBeLessThanOrEqual(view.view.route.totalCostMs);
    }
    expect([...graph.places.values()].filter((p) => /FSTAIR|-EXIT-/.test(p.id))).toEqual([]);
  });

  it('reaching the exit marks it reached and leaves nothing to visit', () => {
    const arrived = reachFirstStop(begin());
    const result = guideToExit(graph, arrived, 'escalator');
    if (!result.ok) throw new Error(result.message);
    const there = reachFirstStop({ ...result.progress, arrivedStopId: null });
    expect(there.order).toEqual([]);
    expect(there.reachedStopIds).toContain(result.exitId);
    expect(there.exiting).toBe(true);
  });

  it('marks the stores dropped from the plan as skipped, and not the ones already reached or the facility stops', () => {
    const arrived = reachFirstStop(begin());
    const result = guideToExit(graph, arrived, 'escalator');
    if (!result.ok) throw new Error(result.message);
    expect(arrived.order.length).toBeGreaterThan(0);
    expect(result.progress.skippedStopIds).toEqual([...arrived.skippedStopIds, ...arrived.order]);
    for (const id of arrived.reachedStopIds) expect(result.progress.skippedStopIds).not.toContain(id);
    expect(result.progress.skippedStopIds).not.toContain(result.exitId);
  });

  it('does not skip a stop twice or a facility stop', () => {
    const base = begin();
    const skipped = skipStop(graph, base, 'escalator', STOPS[1] ?? '');
    if (!skipped.ok) throw new Error(skipped.message);
    const result = guideToExit(graph, skipped.progress, 'escalator');
    if (!result.ok) throw new Error(result.message);
    expect(result.progress.skippedStopIds.filter((id) => id === STOPS[1])).toHaveLength(1);
    const withFacility = { ...base, facilityStopIds: [STOPS[2] ?? ''] };
    const again = guideToExit(graph, withFacility, 'escalator');
    if (!again.ok) throw new Error(again.message);
    expect(again.progress.skippedStopIds).not.toContain(STOPS[2]);
  });

  it('fails clearly when no entrance exists', () => {
    const bare: Graph = { ...graph, placesByFacilityType: new Map() };
    const result = guideToExit(bare, begin(), 'escalator');
    expect(result.ok).toBe(false);
  });
});

describe('storePosition (stop N of M)', () => {
  it('counts reached and remaining stores only', () => {
    const progress = begin();
    expect(storePosition(graph, progress, STOPS[0] ?? '')).toEqual({ index: 1, total: 3 });
    expect(storePosition(graph, progress, STOPS[2] ?? '')).toEqual({ index: 3, total: 3 });
  });

  it('leaves skipped stores out of both numbers', () => {
    const skipped = skipStop(graph, begin(), 'escalator', STOPS[1] ?? '');
    if (!skipped.ok) throw new Error(skipped.message);
    expect(storePosition(graph, skipped.progress, STOPS[2] ?? '')).toEqual({ index: 2, total: 2 });
    expect(storePosition(graph, skipped.progress, STOPS[1] ?? '').index).toBe(0);
  });

  it('ignores facility stops and the exit', () => {
    const arrived = reachFirstStop(begin());
    const exit = guideToExit(graph, arrived, 'escalator');
    if (!exit.ok) throw new Error(exit.message);
    const total = storePosition(graph, exit.progress, STOPS[0] ?? '');
    expect(total).toEqual({ index: 1, total: 1 });
    expect(storePosition(graph, exit.progress, exit.exitId).index).toBe(0);
  });
});

describe('S12: a chosen restaurant as the next stop', () => {
  it('adds the place first, as an extra stop, and reports the minutes it adds', () => {
    const progress = begin();
    const minutes = placeStopMinutes(graph, progress, 'escalator', ['ST-SF-009', 'ST-TF-004', 'NOPE']);
    expect(minutes['ST-SF-009']).toBeGreaterThanOrEqual(1);
    expect(minutes['NOPE']).toBeUndefined();
    const added = addPlaceStop(graph, progress, 'escalator', 'ST-SF-009');
    if (!added.ok) throw new Error(added.message);
    expect(added.progress.order[0]).toBe('ST-SF-009');
    expect(added.progress.order.slice(1)).toEqual(STOPS);
    expect(added.progress.facilityStopIds).toContain('ST-SF-009');
    expect(added.addedMinutes).toBe(minutes['ST-SF-009']);
  });

  it('refuses a place already on the route or not in the data', () => {
    expect(addPlaceStop(graph, begin(), 'escalator', 'ST-FF-001').ok).toBe(false);
    expect(addPlaceStop(graph, begin(), 'escalator', 'ST-XX-999').ok).toBe(false);
  });
});
