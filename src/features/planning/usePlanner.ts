import { useCallback, useEffect, useState } from 'react';
import { MIN_STAGE_MS, finalStage, statusAt } from './planner';
import type { PlannerRun, PlannerStatus } from './planner';

export interface PlannerProgress {
  /** Index of the stage being shown. Stages before it are ticked; STAGES.length means all are ticked. */
  stage: number;
  status: PlannerStatus;
  skip: () => void;
}

/**
 * Walks the display through the stages of a finished run, at least `minStageMs` per stage so each is readable.
 * `skip` jumps to the end. Timers are cancelled when the screen unmounts.
 */
export function usePlanner(run: PlannerRun, minStageMs: number = MIN_STAGE_MS): PlannerProgress {
  const [stage, setStage] = useState(0);
  const last = finalStage(run);

  useEffect(() => {
    if (stage >= last) return undefined;
    const timer = setTimeout(() => {
      setStage((current) => Math.min(current + 1, last));
    }, minStageMs);
    return () => {
      clearTimeout(timer);
    };
  }, [stage, last, minStageMs]);

  const skip = useCallback(() => {
    setStage(last);
  }, [last]);

  return { stage, status: statusAt(run, stage), skip };
}
