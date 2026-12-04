import { BixSprite } from '../../../ui/BixSprite/BixSprite';
import { STAGES, STAGE_TITLES } from '../planner';
import type { PlannerStatus } from '../planner';
import styles from './PlanningScene.module.css';
import { glideStep } from './stage-progress';
import type { LaneStore } from './stage-progress';

export interface PlanningSceneProps {
  stage: number;
  planner: PlannerStatus;
  stores: readonly LaneStore[];
}

function bubbleText(stage: number, planner: PlannerStatus): string {
  if (planner === 'done') return 'All planned! Ready when you are.';
  if (planner === 'failed') return "Hmm, something doesn't connect.";
  return `${STAGE_TITLES[stage] ?? STAGE_TITLES[0] ?? 'Planning'}…`;
}

/**
 * The midnight planning scene (owner choice, S12 option A): Bix sits beside the stops and bobs gently, and his speech
 * bubble says what he is doing in the real planning stage. It replaced the store lane with Bix gliding along a rail.
 * Decorative (the checklist is the accessible version) and pointer-transparent. Lazy-loaded.
 */
export default function PlanningScene({ stage, planner }: PlanningSceneProps) {
  const step = glideStep(stage, planner, STAGES.length);
  return (
    <div className={styles.scene} data-testid="planning-scene" data-step={step} aria-hidden="true">
      <div className={styles.beside}>
        <span className={styles.bob} data-anim>
          <BixSprite pose={planner === 'done' ? 'flying-wave' : 'thinking'} size={84} surface="night" decorative />
        </span>
        <span className={styles.bubble}>{bubbleText(stage, planner)}</span>
      </div>
    </div>
  );
}
