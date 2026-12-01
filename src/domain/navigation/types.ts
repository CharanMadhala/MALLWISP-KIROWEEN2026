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
  finished: boolean;
}

export type NavResult<T> = ({ ok: true } & T) | { ok: false; message: string };

export interface FacilityOption {
  type: string;
  label: string;
  count: number;
}
