import { ROUTING_CONFIG } from '../routing';
import type { Graph, RouteRequest } from '../routing';
import type { ChosenStop } from '../discovery';
import type { RoutePlanError, RoutePlanInput } from './types';

export interface BuiltRequest {
  request: RouteRequest;
  routed: ChosenStop[];
  unrouted: ChosenStop[];
}

export const NO_STOPS_ERROR: RoutePlanError = { code: 'no_stops', message: 'There are no stores left on your route. Go back and choose a store.' };

/**
 * Maps stores to graph places and builds the engine request. Removed stores and stores with no place on the
 * map are left out. A manual order is kept for the stores still present; new stores are appended.
 */
export function buildRouteRequest(input: RoutePlanInput, graph: Graph): { ok: true; built: BuiltRequest } | { ok: false; error: RoutePlanError } {
  const removed = new Set(input.removedStoreIds);
  const remaining = input.stops.filter((stop) => !removed.has(stop.storeId));
  const routed = remaining.filter((stop) => graph.places.has(stop.storeId));
  const unrouted = remaining.filter((stop) => !graph.places.has(stop.storeId));

  if (routed.length === 0) return { ok: false, error: NO_STOPS_ERROR };
  if (routed.length > ROUTING_CONFIG.maxStops) {
    return {
      ok: false,
      error: {
        code: 'too_many_stops',
        message: `A trip can have up to ${String(ROUTING_CONFIG.maxStops)} stores and you have ${String(routed.length)}. Remove some stores to continue.`,
      },
    };
  }

  const present = new Set(routed.map((stop) => stop.storeId));
  const manual = input.manualOrder === null ? null : input.manualOrder.filter((id, i, all) => present.has(id) && all.indexOf(id) === i);
  const stopIds =
    manual === null ? routed.map((stop) => stop.storeId) : [...manual, ...routed.map((stop) => stop.storeId).filter((id) => !manual.includes(id))];

  return {
    ok: true,
    built: {
      request: { startNodeId: input.startNodeId, stopIds, preference: input.preference, order: manual === null ? 'optimise' : 'manual' },
      routed,
      unrouted,
    },
  };
}
