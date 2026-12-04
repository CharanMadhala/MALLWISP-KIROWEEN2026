import type { CSSProperties } from 'react';
import { BixSprite } from '../../../ui/BixSprite/BixSprite';
import { STAGES, STAGE_TITLES } from '../planner';
import type { PlannerStatus } from '../planner';
import styles from './PlanningScene.module.css';
import { glideStep } from './stage-progress';
import type { LaneStore } from './stage-progress';

/**
 * S12: three alternatives to the old store lane with Bix gliding along a rail (the owner did not like it).
 *  a: Bix sits beside the stops and bobs gently; his bubble says what he is doing now.
 *  b: a stack of floor slabs; Bix flies up to the floor being planned and floors with stops light up.
 *  c: a thinking Bix inside a progress ring that fills one quarter per real stage.
 */
export type SceneVariant = 'a' | 'b' | 'c';

export interface PlanningSceneProps {
  stage: number;
  planner: PlannerStatus;
  stores: readonly LaneStore[];
  variant?: SceneVariant;
  /** Floor ids from bottom to top, and the floors that have stops (variant b). */
  floors?: readonly { id: string; name: string }[];
  stopFloors?: readonly string[];
}

function bubbleText(stage: number, planner: PlannerStatus): string {
  if (planner === 'done') return 'All planned! Ready when you are.';
  if (planner === 'failed') return "Hmm, something doesn't connect.";
  return `${STAGE_TITLES[stage] ?? STAGE_TITLES[0] ?? 'Planning'}…`;
}

/** Decorative (the checklist is the accessible version) and pointer-transparent. Lazy-loaded. */
export default function PlanningScene({ stage, planner, variant = 'a', floors = [], stopFloors = [] }: PlanningSceneProps) {
  const step = glideStep(stage, planner, STAGES.length);
  const fraction = Math.min(1, step / STAGES.length);

  if (variant === 'b') {
    // Bix climbs from the bottom floor to the top as the real stages complete.
    const top = Math.max(0, floors.length - 1);
    const level = Math.round(fraction * top);
    const ordered = [...floors].reverse();
    return (
      <div className={styles.scene} data-testid="planning-scene" data-variant="b" data-step={step} aria-hidden="true">
        <div className={styles.stack}>
          {ordered.map((floor) => {
            const index = floors.findIndex((f) => f.id === floor.id);
            const hasStop = stopFloors.includes(floor.id);
            return (
              <div key={floor.id} className={`${styles.slab} ${hasStop ? styles.slabStop : ''} ${index === level ? styles.slabHere : ''}`}>
                <span>{floor.id}</span>
                {index === level ? (
                  <span className={styles.slabBix} data-anim>
                    <BixSprite pose="flying" size={44} surface="night" decorative />
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'c') {
    return (
      <div className={styles.scene} data-testid="planning-scene" data-variant="c" data-step={step} aria-hidden="true">
        <div className={styles.ring} style={{ '--fill': `${String(Math.round(fraction * 360))}deg` } as CSSProperties}>
          <span className={styles.ringInner}>
            <BixSprite pose="thinking" size={72} surface="night" decorative />
          </span>
        </div>
        <p className={styles.caption}>{bubbleText(stage, planner)}</p>
      </div>
    );
  }

  return (
    <div className={styles.scene} data-testid="planning-scene" data-variant="a" data-step={step} aria-hidden="true">
      <div className={styles.beside}>
        <span className={styles.bob} data-anim>
          <BixSprite pose={planner === 'done' ? 'flying-wave' : 'thinking'} size={84} surface="night" decorative />
        </span>
        <span className={styles.bubble}>{bubbleText(stage, planner)}</span>
      </div>
    </div>
  );
}
