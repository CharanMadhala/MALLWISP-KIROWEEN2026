import { describe, expect, it } from 'vitest';

import { idleDelay, IDLE_MAX_MS, IDLE_MIN_MS, pickIdleAction, startIdleScheduler } from './idle-scheduler';
import type { IdleAction } from './idle-scheduler';

describe('idle timing and choice', () => {
  it('keeps delays inside the range', () => {
    expect(idleDelay(() => 0)).toBe(IDLE_MIN_MS);
    expect(idleDelay(() => 0.999999)).toBe(IDLE_MAX_MS);
  });
  it('can choose every action', () => {
    expect([0, 0.5, 0.8, 0.95].map((n) => pickIdleAction(() => n))).toEqual(['bob', 'tilt', 'glide', 'look']);
  });
});

describe('startIdleScheduler', () => {
  function fakeClock() {
    const pending: { id: number; callback: () => void; ms: number }[] = [];
    let next = 1;
    return {
      pending,
      clock: {
        set: (callback: () => void, ms: number) => {
          const id = next++;
          pending.push({ id, callback, ms });
          return id;
        },
        clear: (handle: unknown) => {
          const index = pending.findIndex((p) => p.id === handle);
          if (index >= 0) pending.splice(index, 1);
        },
      },
      fire: () => pending.shift()?.callback(),
    };
  }

  it('fires actions, schedules the next one, and stops cleanly', () => {
    const fake = fakeClock();
    const seen: IdleAction[] = [];
    const stop = startIdleScheduler({ random: () => 0, clock: fake.clock, onAction: (a) => seen.push(a) });
    expect(fake.pending).toHaveLength(1);
    fake.fire();
    fake.fire();
    expect(seen).toEqual(['bob', 'bob']);
    expect(fake.pending).toHaveLength(1);
    stop();
    expect(fake.pending).toHaveLength(0);
  });
});
