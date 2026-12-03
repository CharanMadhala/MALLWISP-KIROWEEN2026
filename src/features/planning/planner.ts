import { planFromChoices } from '../../domain/route-plan';
import type { RoutePlanError, RoutePlanInput, RoutePlanResult } from '../../domain/route-plan';
import type { Graph } from '../../domain/routing';

export const STAGES = ['Finding your stores', 'Arranging destinations', 'Planning floor changes', 'Preparing checkpoints'] as const;
export const STAGE_TITLES = ['Finding your stores…', 'Arranging your destinations…', 'Planning floor changes…', 'Preparing checkpoints…'] as const;
/** Kept for existing callers; the value lives in `timing.ts`. */
export { STAGE_MS as MIN_STAGE_MS } from './timing';

export interface StageOutcome {
  /** Short line shown under the title once the stage has finished. */
  detail: string;
}

export type PlannerRun =
  | { ok: true; plan: Extract<RoutePlanResult, { ok: true }>; outcomes: StageOutcome[] }
  | { ok: false; failedStage: number; error: RoutePlanError; outcomes: StageOutcome[] };

function plural(n: number, one: string, many: string): string {
  return `${String(n)} ${n === 1 ? one : many}`;
}

/**
 * Plans the trip once (one synchronous call to the route-plan domain) and describes its result as four stages.
 * The stages are a presentation of that single result, revealed on a timer by `usePlanner`; they are not four
 * separate computations. Stage details come from real output (store count, floor changes, checkpoints). A failure
 * is reported at stage 0 for "no stops" and "too many stops", otherwise at stage 1 (decision 0021).
 */
export function runPlanner(graph: Graph, input: RoutePlanInput): PlannerRun {
  const outcomes: StageOutcome[] = [];
  const plan = planFromChoices(graph, input);
  if (!plan.ok) {
    const early = plan.error.code === 'no_stops' || plan.error.code === 'too_many_stops';
    return { ok: false, failedStage: early ? 0 : 1, error: plan.error, outcomes };
  }
  const stores = plan.view.totals.stops;
  outcomes.push({ detail: `Matched ${plural(stores, 'store', 'stores')} to the mall map` });
  outcomes.push({ detail: `Put ${plural(stores, 'stop', 'stops')} in order` });
  const changes = plan.view.connectors.length;
  outcomes.push({ detail: changes === 0 ? 'No floor change needed' : plural(changes, 'floor change', 'floor changes') });
  const checkpoints = plan.route.legs.reduce((sum, leg) => sum + leg.checkpoints.length, 0);
  outcomes.push({ detail: plural(checkpoints, 'checkpoint', 'checkpoints') });
  return { ok: true, plan, outcomes };
}

export type PlannerStatus = 'running' | 'done' | 'failed';

/** The last stage index the display reaches: 4 (all ticked) on success, the failed stage on failure. */
export function finalStage(run: PlannerRun): number {
  return run.ok ? STAGES.length : run.failedStage;
}

/** Status at a display stage: still running until the final stage is reached. */
export function statusAt(run: PlannerRun, stage: number): PlannerStatus {
  if (stage < finalStage(run)) return 'running';
  return run.ok ? 'done' : 'failed';
}
