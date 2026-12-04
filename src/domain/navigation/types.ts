// Pure navigation types. No React, DOM, network or AI imports are allowed in src/domain.
import type { Instruction, Route } from '../routing';

export const MAX_FACILITY_STOPS = 4;

/**
 * The stored part of a navigation session. The route itself is never stored: it is derived from the anchor,
 * the stop order and the preference, so a data change cannot leave a stale route behind.
 */
export interface NavProgress {
  /** The node the current route was planned from: the confirmed start, or the last arrival or position fix. */
  anchorNodeId: string;
  /** Place ids still to visit, in visiting order (stores and facility stops). */
  order: string[];
  /** Instructions whose checkpoint the shopper has confirmed since the anchor. */
  confirmedCheckpoints: number;
  /** Instructions the shopper said they completed. Always `confirmedCheckpoints` or one more. */
  instructionsDone: number;
  reachedStopIds: string[];
  skippedStopIds: string[];
  /** Facility stops added during the trip (reached or not). They are extra beyond the store limit. */
  facilityStopIds: string[];
  /** The stop just reached, until the shopper continues. */
  arrivedStopId: string | null;
  /** Shopping list item ids the shopper ticked as bought (S8). Independent of the store being done. */
  purchasedItemIds: string[];
  /** The store where each bought item was ticked (S12). Other stores show it as already bought. */
  purchasedAt: Record<string, string>;
  /** Store ids the shopper marked "Store visit complete" (S8). Independent of purchases. */
  doneStoreIds: string[];
  /** Walking so far, from route data: metres and milliseconds added at each arrival and each re-plan (S8). */
  walkedM: number;
  walkedMs: number;
  /** True while the shopper is being guided to an entrance after the shopping (S8). */
  exiting: boolean;
}

export interface NavStep {
  /** Index in the flat list of all remaining instructions. */
  index: number;
  legIndex: number;
  /** The stop this instruction leads to. */
  stopId: string;
  kind: Instruction['kind'];
  text: string;
  distanceM?: number;
  /** The node the shopper confirms by reaching the checkpoint. */
  checkpointNodeId: string;
  /** Floor of that checkpoint. */
  floorId: string;
  /** Floor the shopper is on before this instruction. */
  fromFloorId: string;
  confirmFloorChange: boolean;
  /** True when this step ends at the leg's destination checkpoint, so reaching it means arriving at the stop. */
  isArrival: boolean;
}

export interface NavView {
  route: Route;
  steps: NavStep[];
  /** The step to follow now, or undefined when no stops remain. */
  current: NavStep | undefined;
  /** The last confirmed position, never a guess. */
  positionNodeId: string;
  positionFloorId: string;
  /** Next stop on the route, if any. */
  nextStopId: string | undefined;
  remaining: { distanceM: number; minutes: number };
  /** True when the shopper said they completed the current instruction. */
  instructionAcknowledged: boolean;
  /** Distance and time of the part of the first leg already confirmed since the anchor. */
  walkedSinceAnchor: { distanceM: number; timeMs: number };
  finished: boolean;
}

export type NavResult<T> = ({ ok: true } & T) | { ok: false; message: string };

/** The result of adding a facility or restaurant stop (S12): the new progress, the stop and the minutes it adds. */
export type FacilityStopResult = NavResult<{ progress: NavProgress; facilityId: string; addedMinutes: number }>;

export interface FacilityOption {
  type: string;
  label: string;
  count: number;
}
