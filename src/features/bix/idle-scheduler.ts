export type IdleAction = 'bob' | 'tilt' | 'glide' | 'look';

export const IDLE_MIN_MS = 4000;
export const IDLE_MAX_MS = 9000;

/** Milliseconds until the next idle move. `random` returns a number in [0, 1). */
export function idleDelay(random: () => number): number {
  return Math.round(IDLE_MIN_MS + random() * (IDLE_MAX_MS - IDLE_MIN_MS));
}

/** Weighted choice: mostly small moves, a glide to another spot now and then, and looking around rarely. */
export function pickIdleAction(random: () => number): IdleAction {
  const roll = random();
  if (roll < 0.4) return 'bob';
  if (roll < 0.7) return 'tilt';
  if (roll < 0.9) return 'glide';
  return 'look';
}

export interface IdleClock {
  set: (callback: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
}

/** Schedules idle actions at random intervals until stopped. Never run under reduced motion. */
export function startIdleScheduler(options: { random: () => number; clock: IdleClock; onAction: (action: IdleAction) => void }): () => void {
  let handle: unknown;
  let stopped = false;
  const schedule = () => {
    handle = options.clock.set(() => {
      if (stopped) return;
      options.onAction(pickIdleAction(options.random));
      schedule();
    }, idleDelay(options.random));
  };
  schedule();
  return () => {
    stopped = true;
    options.clock.clear(handle);
  };
}
