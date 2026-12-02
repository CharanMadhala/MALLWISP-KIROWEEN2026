import { planRoute } from '../routing';
import type { Graph } from '../routing';
import { buildRouteRequest } from './build-request';
import type { RoutePlanInput, RoutePlanResult } from './types';
import { planErrorMessage, toViewModel } from './view-model';

/** Builds the request from the shopper's choices, runs the S2 engine and shapes the result for Screen 8. */
export function planFromChoices(graph: Graph, input: RoutePlanInput): RoutePlanResult {
  const built = buildRouteRequest(input, graph);
  if (!built.ok) return built;
  const { request, routed, unrouted } = built.built;
  const planned = planRoute(graph, request);
  if (!planned.ok) return { ok: false, error: planErrorMessage(planned.error) };
  return {
    ok: true,
    route: planned.route,
    request,
    view: toViewModel(planned.route, graph, routed),
    unrouted,
    orderedStoreIds: planned.route.stopIds,
  };
}
