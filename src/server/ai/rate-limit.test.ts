import { describe, expect, it } from 'vitest';

import { createRateLimiter } from './rate-limit';

describe('rate limiter', () => {
  it('allows max requests per window, then reports a retry delay', () => {
    let t = 1_000_000;
    const limiter = createRateLimiter({ max: 3, windowSeconds: 60, now: () => t });
    for (let i = 0; i < 3; i += 1) {
      expect(limiter.check('a').ok).toBe(true);
      t += 1000;
    }
    const blocked = limiter.check('a');
    expect(blocked).toEqual({ ok: false, retryAfterSeconds: 57 });
  });

  it('slides: old hits expire', () => {
    let t = 0;
    const limiter = createRateLimiter({ max: 1, windowSeconds: 10, now: () => t });
    expect(limiter.check('a').ok).toBe(true);
    t = 9999;
    expect(limiter.check('a').ok).toBe(false);
    t = 10_001;
    expect(limiter.check('a').ok).toBe(true);
  });

  it('keeps clients apart', () => {
    const limiter = createRateLimiter({ max: 1, windowSeconds: 60, now: () => 0 });
    expect(limiter.check('a').ok).toBe(true);
    expect(limiter.check('b').ok).toBe(true);
    expect(limiter.check('a').ok).toBe(false);
  });
});
