import type { CSSProperties } from 'react';
import { BixSprite } from '../../../ui/BixSprite/BixSprite';
import { LANE_SCROLL_S } from '../timing';
import { StoreSticker } from '../../../ui/StoreSticker/StoreSticker';
import { STAGES } from '../planner';
import type { PlannerStatus } from '../planner';
import styles from './PlanningScene.module.css';
import { glideStep, laneLoop } from './stage-progress';
import type { LaneStore } from './stage-progress';

export interface PlanningSceneProps {
  stage: number;
  planner: PlannerStatus;
  stores: readonly LaneStore[];
}

/**
 * The midnight planning scene: the chosen stores scroll past in a lane and Bix glides along a track one step per real
 * planning stage. Decorative (the checklist is the accessible version) and pointer-transparent. Lazy-loaded.
 */
export default function PlanningScene({ stage, planner, stores }: PlanningSceneProps) {
  const step = glideStep(stage, planner, STAGES.length);
  const tiles = laneLoop(stores);
  return (
    <div className={styles.scene} data-testid="planning-scene" data-step={step} aria-hidden="true" style={{ '--lane-s': `${String(LANE_SCROLL_S)}s` } as CSSProperties}>
      {tiles.length > 0 ? (
        <div className={styles.lane}>
          <div className={styles.track}>
            {tiles.map((store, index) => (
              <span key={`${store.storeId}:${String(index)}`} className={styles.tile}>
                <StoreSticker storeId={store.storeId} name={store.name} group={store.group} size="sm" />
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <div className={styles.path}>
        <span className={styles.rail} />
        <span className={`${styles.glide} ${styles[`step${String(step)}`] ?? ''}`} data-testid="planning-bix">
          <BixSprite pose="flying" size={64} surface="night" decorative />
        </span>
      </div>
    </div>
  );
}
