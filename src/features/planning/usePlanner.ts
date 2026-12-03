import { useCallback, useEffect, useState } from 'react';
import { finalStage, statusAt } from './planner';
import type { PlannerRun, PlannerStatus } from './planner';
import { STAGE_MS, STOP_REVEAL_MS, stageDurationMs } from './timing';

export interface PlannerProgress {
  /** Index of the stage being shown. Stages before it are ticked; STAGES.length means all are ticked. */
  stage: number;
  status: PlannerStatus;
  skip: () => void;
}

function stopCountOf(run: PlannerRun): number {
  return run.ok ? run.plan.view.totals.stops : 0;
}

/**
 * Walks the display through the stages of a finished run, at least `minStageMs` per stage so each is readable.
 * The arranging stage also waits for every stop's reveal slot (see `timing.ts`).
 * `skip` jumps to the end. Timers are cancelled when the screen unmounts.
 */
export function usePlanner(run: PlannerRun, minStageMs: number = STAGE_MS, revealMs: number = STOP_REVEAL_MS): PlannerProgress {
  const [stage, setStage] = useState(0);
  const last = finalStage(run);
  const stops = stopCountOf(run);

  useEffect(() => {
    if (stage >= last) return undefined;
    const timer = setTimeout(() => {
      setStage((current) => Math.min(current + 1, last));
    }, stageDurationMs(stage, stops, minStageMs, revealMs));
    return () => {
      clearTimeout(timer);
    };
  }, [stage, last, stops, minStageMs, revealMs]);

  const skip = useCallback(() => {
    setStage(last);
  }, [last]);

  return { stage, status: statusAt(run, stage), skip };
}
