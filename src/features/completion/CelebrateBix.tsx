import { lazy, useEffect, useState } from 'react';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { LazyScene } from '../../ui/motion/LazyScene';
import { prefersReducedMotion } from '../../ui/motion/reduced-motion';
import styles from './CelebrateBix.module.css';

const Celebration = lazy(() => import('./Celebration'));

/** Glide length; the celebrating pose follows. A timer backs up `animationend` (a hidden tab may never fire it). */
export const FLY_IN_MS = 900;

export type CelebratePhase = 'fly' | 'celebrate';

/** Reduced motion, and any render without a window (static tests), start at the final pose. */
export function initialPhase(win: Pick<Window, 'matchMedia'> | undefined = typeof window === 'undefined' ? undefined : window): CelebratePhase {
  if (win === undefined) return 'celebrate';
  return prefersReducedMotion(win) ? 'celebrate' : 'fly';
}

/**
 * Screen 12 (S11, owner answer 11B): Bix flies into the lilac tile, then turns to the celebrating pose with a small
 * squash, the sparkles play and he bobs gently. Approved sprites only and no wing flapping. Both poses sit on the
 * light lilac tile, never on night. Decorative: the heading says the journey is complete.
 */
export function CelebrateBix() {
  const [phase, setPhase] = useState<CelebratePhase>(() => initialPhase());

  useEffect(() => {
    if (phase !== 'fly') return undefined;
    const timer = setTimeout(() => {
      setPhase('celebrate');
    }, FLY_IN_MS + 100);
    return () => {
      clearTimeout(timer);
    };
  }, [phase]);

  return (
    <span className={styles.stage} data-testid="celebrate-bix" data-phase={phase}>
      {phase === 'fly' ? (
        <span
          className={styles.fly}
          onAnimationEnd={() => {
            setPhase('celebrate');
          }}
        >
          <BixSprite pose="flying" size={150} decorative />
        </span>
      ) : (
        <>
          <span className={styles.celebrate}>
            <BixSprite pose="celebrating" size={170} decorative />
          </span>
          <LazyScene fallback={null}>
            <Celebration />
          </LazyScene>
        </>
      )}
    </span>
  );
}
