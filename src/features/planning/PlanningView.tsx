import { lazy } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { StopView } from '../../domain/route-plan';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Button } from '../../ui/Button/Button';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ArrowRight, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { NightScope } from '../../ui/layout/NightScope';
import { LazyScene } from '../../ui/motion/LazyScene';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { StoreSticker } from '../../ui/StoreSticker/StoreSticker';
import { STAGES, STAGE_TITLES } from './planner';
import type { PlannerRun, PlannerStatus } from './planner';
import styles from './PlanningScreen.module.css';
import { segmentStates } from './scene/stage-progress';
import { ARRANGING_STAGE, STOP_REVEAL_MS, STOP_SLIDE_MS } from './timing';
import type { SceneVariant } from './scene/PlanningScene';

const PlanningScene = lazy(() => import('./scene/PlanningScene'));

export interface PlanningViewProps {
  /** `loading` while the mall data loads, `error` if it did not, `ready` once there is a run to show. */
  status: 'loading' | 'error' | 'ready';
  run: PlannerRun | undefined;
  stage: number;
  planner: PlannerStatus;
  floorNames: Readonly<Record<string, string>>;
  groups: Readonly<Record<string, string | undefined>>;
  onSkip: () => void;
  onSeeRoute: () => void;
  onChangeStart: () => void;
  onChangeStores: () => void;
  onRetry: () => void;
  /** S12: which planning scene to show (owner is choosing between a, b and c). */
  sceneVariant?: SceneVariant;
  /** Floors bottom to top and the floors with stops, for scene b. */
  sceneFloors?: readonly { id: string; name: string }[];
}

function stageClass(index: number, stage: number, planner: PlannerStatus): string {
  if (index < stage) return styles.done ?? '';
  if (index === stage) return planner === 'failed' ? (styles.failed ?? '') : (styles.active ?? '');
  return '';
}

function stageWord(index: number, stage: number, planner: PlannerStatus): string {
  if (index < stage) return 'done';
  if (index === stage) return planner === 'failed' ? 'problem' : 'in progress';
  return 'waiting';
}

function flatStops(run: PlannerRun | undefined): StopView[] {
  if (run === undefined || !run.ok) return [];
  return run.plan.view.sections.flatMap((section) => section.entries.flatMap((entry) => (entry.kind === 'stop' ? [entry.stop] : [])));
}

/** Screen 5: the real planning stages and the stops sliding into order. No state of its own. */
export function PlanningView(props: PlanningViewProps): ReactNode {
  const { run, stage, planner } = props;
  const stops = flatStops(run);
  const title = planner === 'done' ? 'Your route is ready' : planner === 'failed' ? "Something doesn't connect" : (STAGE_TITLES[stage] ?? STAGE_TITLES[0]);
  const detail =
    run === undefined
      ? 'Bix is opening the mall map'
      : planner === 'done' && run.ok
        ? `${String(run.plan.view.totals.stops)} ${run.plan.view.totals.stops === 1 ? 'stop' : 'stops'} · ${String(run.plan.view.totals.distanceM)} m · about ${String(run.plan.view.totals.minutes)} ${run.plan.view.totals.minutes === 1 ? 'minute' : 'minutes'}`
        : (run?.outcomes[stage - 1]?.detail ?? 'Matching your chosen stores to the mall map');
  // The stops slide in one by one while "Arranging destinations" runs; after that (or after Skip) they are all in place.
  const arranged = stage >= ARRANGING_STAGE || planner === 'done';
  const staggered = stage === ARRANGING_STAGE && planner === 'running';

  return (
    <NightScope className={styles.plan}>
      <Eyebrow variant="chip">Planning your route</Eyebrow>
      <h1 className="h1" tabIndex={-1}>
        {title}
      </h1>

      {props.status === 'error' ? (
        <>
          <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The mall map did not load">
            Your list and choices are safe. Try again, or go back to choose your start.
          </Notice>
          <div className={styles.row}>
            <Button variant="primary" onClick={props.onRetry}>
              Try again
            </Button>
            <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onChangeStart}>
              Change start
            </Button>
          </div>
        </>
      ) : null}

      {/* S12: the loading state uses the same layout as the ready state, so nothing pops in or jumps when the data arrives. */}
      {props.status !== 'error' ? (
        <>
          <p className={styles.status} aria-live="polite">
            {props.status === 'loading' ? (
              <span className={styles.row}>
                <Loader label="Loading the mall map" />
                <span>Bix is opening the mall map…</span>
              </span>
            ) : (
              detail
            )}
          </p>
          <div className={styles.scene}>
            <div className={styles.col}>
              <ol className={styles.checklist} aria-label="Planning stages">
                {STAGES.map((label, index) => (
                  <li key={label} className={stageClass(index, stage, planner)}>
                    {label}
                    <span className={styles.srOnly}> ({stageWord(index, stage, planner)})</span>
                  </li>
                ))}
              </ol>
              <div className={styles.segs} aria-hidden="true">
                {segmentStates(stage, planner, STAGES.length).map((state, index) => (
                  <span key={STAGES[index]} className={`${styles.seg} ${state === 'waiting' ? '' : (styles[state] ?? '')}`} data-state={state} />
                ))}
              </div>
            </div>
            <div className={styles.col}>
              <span className={styles.laneTitle}>Your stops, in order</span>
              {stops.length > 0 ? (
                <ol className={styles.order}>
                  {stops.map((stop, index) => (
                    <li
                      key={stop.storeId}
                      className={arranged ? styles.in : undefined}
                      style={{ '--slide-ms': `${String(STOP_SLIDE_MS)}ms`, '--slide-delay': staggered ? `${String(index * STOP_REVEAL_MS)}ms` : '0ms' } as CSSProperties}
                    >
                      <span className={styles.num}>{stop.order}</span>
                      <StoreSticker storeId={stop.storeId} name={stop.storeName} group={props.groups[stop.storeId]} size="sm" />
                      <div>
                        <b>{stop.storeName}</b>
                        <small>
                          {props.floorNames[stop.floor] ?? stop.floor} · {index === 0 ? `${String(stop.addedDistanceM)} m from start` : `+${String(stop.addedDistanceM)} m`}
                        </small>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className={styles.order} aria-hidden="true">
                  {[0, 1, 2].map((n) => (
                    <li key={n} className={styles.ghost}>
                      <span className={styles.num} />
                      <span className={styles.ghostLine} />
                    </li>
                  ))}
                </ol>
              )}
              <LazyScene
                fallback={
                  <div className={styles.row}>
                    <BixSprite pose="thinking" size={72} surface="night" />
                    <span className={styles.waiting}>Stops slide into place as Bix orders them.</span>
                  </div>
                }
              >
                <PlanningScene
                  stage={stage}
                  planner={planner}
                  variant={props.sceneVariant ?? 'a'}
                  floors={props.sceneFloors ?? []}
                  stopFloors={stops.map((stop) => stop.floor)}
                  stores={stops.map((stop) => ({ storeId: stop.storeId, name: stop.storeName, group: props.groups[stop.storeId] }))}
                />
              </LazyScene>
            </div>
          </div>

          {planner === 'failed' && run !== undefined && !run.ok ? (
            <>
              <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="A valid route can't be made">
                {run.error.message}
              </Notice>
              <div className={styles.row}>
                <Button size="sm" onClick={props.onChangeStores}>
                  Choose another store
                </Button>
                <Button size="sm" onClick={props.onChangeStart}>
                  Change start
                </Button>
              </div>
            </>
          ) : null}
          <div className={styles.actions}>
          {planner === 'done' ? (
            <div className={styles.row}>
              <Button variant="primary" size="lg" trailingIcon={<Icon icon={ArrowRight} />} onClick={props.onSeeRoute}>
                See my route
              </Button>
            </div>
          ) : null}
          {planner === 'running' && props.status === 'ready' ? (
            <div className={styles.row}>
              <Button variant="ghost" size="sm" onClick={props.onSkip}>
                Skip animation
              </Button>
            </div>
          ) : null}
          </div>
        </>
      ) : null}
    </NightScope>
  );
}
