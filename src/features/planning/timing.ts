// Every tunable timing of the planning scene (Screen 5) lives here, so the owner can try other values in one place
// (S11, owner answer 4A: about twice as slow, stops one by one). Reduced motion ignores all of them.

/** Minimum time each planning stage stays on screen. */
export const STAGE_MS = 1200;

/** Time slot for each stop sliding into its numbered place during "Arranging destinations". */
export const STOP_REVEAL_MS = 1000;

/** Duration of one slide-in (shorter than the slot, so each stop settles before the next starts). */
export const STOP_SLIDE_MS = 600;

/** One loop of the storefront lane behind Bix, in seconds. */
export const LANE_SCROLL_S = 36;

/** Index of the "Arranging destinations" stage, during which the stops slide in. */
export const ARRANGING_STAGE = 1;

/**
 * How long a stage stays on screen. The arranging stage waits until every stop has had its reveal slot,
 * so the last stop is in place before the next stage starts.
 */
export function stageDurationMs(stage: number, stopCount: number, stageMs: number = STAGE_MS, revealMs: number = STOP_REVEAL_MS): number {
  if (stage !== ARRANGING_STAGE) return stageMs;
  return Math.max(stageMs, stopCount * revealMs);
}
