import type { ChosenStop } from '../discovery';
import type { ConnectorType, Preference, Route, RouteRequest } from '../routing';

export interface RoutePlanInput {
  /** One stop per store, from `stopsFromChoices`. */
  stops: readonly ChosenStop[];
  startNodeId: string;
  preference: Preference;
  /** The shopper's own order as store ids, or null for the optimised order. */
  manualOrder: readonly string[] | null;
  removedStoreIds: readonly string[];
}

export type RoutePlanErrorCode =
  | 'no_stops'
  | 'too_many_stops'
  | 'unknown_start'
  | 'unknown_stop'
  | 'unreachable'
  | 'no_feasible_order';

export interface RoutePlanError {
  code: RoutePlanErrorCode;
  /** Plain language, with a next action. */
  message: string;
}

export interface StopView {
  storeId: string;
  storeName: string;
  floor: string;
  /** 1-based position in the route. */
  order: number;
  itemIds: readonly string[];
  /** Walking distance of the leg that ends at this stop, rounded to 10 m. */
  addedDistanceM: number;
}

export interface ConnectorView {
  type: ConnectorType;
  direction: 'up' | 'down';
  fromFloorId: string;
  toFloorId: string;
  /** For example "Escalator up to First Floor". */
  text: string;
}

export type TimelineEntry =
  | { kind: 'start'; floor: string }
  | { kind: 'stop'; stop: StopView };

export interface FloorSectionView {
  floorId: string;
  floorName: string;
  entries: TimelineEntry[];
  /** The floor change that leads into this section; absent for the first section. */
  arrival?: ConnectorView;
  stopCount: number;
}

export interface RouteTotals {
  distanceM: number;
  minutes: number;
  stops: number;
  floors: number;
}

export interface RouteViewModel {
  sections: FloorSectionView[];
  connectors: ConnectorView[];
  totals: RouteTotals;
}

export interface RoutePlan {
  route: Route;
  request: RouteRequest;
  view: RouteViewModel;
  /** Stops that are not on the map and were not sent to the engine. */
  unrouted: ChosenStop[];
  /** Store ids in visiting order. */
  orderedStoreIds: string[];
}

export type RoutePlanResult = ({ ok: true } & RoutePlan) | { ok: false; error: RoutePlanError };
