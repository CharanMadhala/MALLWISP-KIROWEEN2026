import { lazy, Suspense, useEffect, useState } from 'react';

import { BIX_MANIFEST } from '../../../assets/bix/manifest';
import type { BixPose } from '../../../assets/bix/manifest';
import { BixSpriteView } from '../../../ui/BixSprite/BixSprite';
import { SPRITE_URLS } from '../../../ui/BixSprite/bix-sprite-asset';
import { Bubble } from '../../../ui/Bubble/Bubble';
import { needsTile, STATE_TABLE } from '../companion-state';
import type { CompanionExpression, CompanionState } from '../companion-state';
import { CuriousAccent, LiftDoor, RoutePlanningCard } from '../expressions/Expressions';
import styles from './BixDemo.module.css';

// Option B is loaded only on this dev page (gallery build). The production app never imports it.
const Bix25D = lazy(() => import('./Bix25D'));

const STATES = Object.keys(STATE_TABLE) as CompanionState[];
const POSES = BIX_MANIFEST.map((entry) => entry.pose);
const EXPRESSIONS: CompanionExpression[] = ['none', 'route-planning', 'floor-transition', 'curious'];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(query.matches);
    query.addEventListener('change', on);
    return () => query.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function BixDemo() {
  const [surface, setSurface] = useState<'light' | 'night'>('light');
  const [state, setState] = useState<CompanionState>('welcome');
  const [pose, setPose] = useState<BixPose>(STATE_TABLE.welcome.pose);
  const [expression, setExpression] = useState<CompanionExpression>('none');
  const reduced = useReducedMotion();

  const pickState = (next: CompanionState) => {
    setState(next);
    setPose(STATE_TABLE[next].pose);
    setExpression(STATE_TABLE[next].expression);
  };
  const line = STATE_TABLE[state].line;
  const tiled = surface === 'night' && needsTile(pose);

  const sprite = (
    <BixSpriteView pose={pose} size={160} decorative surface={tiled ? 'light' : surface} manifest={BIX_MANIFEST} urls={SPRITE_URLS} />
  );
  return (
    <main className={styles.page} data-surface={surface}>
      <h1 className={styles.title}>Bix companion options (dev page)</h1>
      <p className={styles.note}>Gallery build only. The app uses option A. Option B is a preview of the same approved sprites as 2.5D cards.</p>
      <div className={styles.toolbar}>
        <label>
          State{' '}
          <select value={state} onChange={(e) => pickState(e.target.value as CompanionState)}>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pose{' '}
          <select value={pose} onChange={(e) => setPose(e.target.value as BixPose)}>
            {POSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label>
          Expression{' '}
          <select value={expression} onChange={(e) => setExpression(e.target.value as CompanionExpression)}>
            {EXPRESSIONS.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <button type="button" aria-pressed={surface === 'light'} onClick={() => setSurface('light')}>
          Light surface
        </button>
        <button type="button" aria-pressed={surface === 'night'} onClick={() => setSurface('night')}>
          Night surface
        </button>
      </div>
      <p className={styles.note} data-testid="bix-demo-readout">
        State {state}, pose {pose}, expression {expression}
      </p>
      <div className={styles.grid}>
        <section className={styles.card} aria-labelledby="opt-a">
          <h2 id="opt-a" className={styles.cardTitle}>
            Option A: 2D sprite companion (built in the app)
          </h2>
          <div className={styles.stageA} data-testid="option-a">
            <div className={styles.figure}>
              {expression === 'floor-transition' ? <LiftDoor /> : null}
              {tiled ? <span className={styles.tile}>{sprite}</span> : sprite}
              {expression === 'route-planning' ? <RoutePlanningCard /> : null}
              {expression === 'curious' ? <CuriousAccent /> : null}
            </div>
            <Bubble>{line}</Bubble>
          </div>
        </section>
        <section className={styles.card} aria-labelledby="opt-b">
          <h2 id="opt-b" className={styles.cardTitle}>
            Option B: 2.5D cards in three.js (preview only)
          </h2>
          <div className={styles.stageB}>
            <Suspense fallback={<p>Loading the 3D preview...</p>}>
              <Bix25D pose={pose} surface={surface} reducedMotion={reduced} />
            </Suspense>
          </div>
        </section>
        <section className={styles.card} aria-labelledby="opt-c">
          <h2 id="opt-c" className={styles.cardTitle}>
            Option C: 3D model (.glb)
          </h2>
          <p className={styles.hold}>On hold: needs owner-supplied assets</p>
        </section>
        <section className={styles.card} aria-labelledby="opt-d">
          <h2 id="opt-d" className={styles.cardTitle}>
            Option D: Rive or Lottie rig
          </h2>
          <p className={styles.hold}>On hold: needs owner-supplied assets</p>
        </section>
      </div>
    </main>
  );
}
