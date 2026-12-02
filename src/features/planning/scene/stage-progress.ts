import type { PlannerStatus } from '../planner';

export type SegmentState = 'done' | 'active' | 'waiting';

/** One state per planning stage, from the real planner stage. Never a percentage. */
export function segmentStates(stage: number, planner: PlannerStatus, total: number): SegmentState[] {
  return Array.from({ length: total }, (_, index): SegmentState => {
    if (index < stage) return 'done';
    if (index === stage && planner === 'running') return 'active';
    return 'waiting';
  });
}

/** Where Bix glides to along the track: one step per finished stage, the end once planning is done. */
export function glideStep(stage: number, planner: PlannerStatus, total: number): number {
  if (planner === 'done') return total;
  return Math.max(0, Math.min(stage, total));
}

export interface LaneStore {
  storeId: string;
  name: string;
  group: string | undefined;
}

/** The lane repeats its stores so the CSS scroll loops without a gap; at least `minimum` tiles are shown. */
export function laneLoop(stores: readonly LaneStore[], minimum = 6): LaneStore[] {
  if (stores.length === 0) return [];
  const copies = Math.max(2, Math.ceil(minimum / stores.length));
  const once = Array.from({ length: copies }, () => stores).flat();
  return [...once, ...once];
}
