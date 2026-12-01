import { describe, expect, it } from 'vitest';

import { backoffMs, retriesAllowed, withRetries } from './retry';
import type { AttemptResult } from './retry';
import type { AiErrorCode } from './types';

const fail = (code: AiErrorCode): AttemptResult<string> => ({ ok: false, error: { code, message: code } });

describe('backoff', () => {
  it('doubles from 250 ms and is capped at 2 s including jitter', () => {
    expect(backoffMs(0, () => 0)).toBe(250);
    expect(backoffMs(1, () => 0)).toBe(500);
    expect(backoffMs(2, () => 0)).toBe(1000);
    expect(backoffMs(3, () => 0)).toBe(2000);
    expect(backoffMs(10, () => 0.999)).toBe(2000);
    expect(backoffMs(0, () => 0.999)).toBe(349);
  });
});

describe('retriesAllowed', () => {
  it('follows the design table', () => {
    expect(retriesAllowed('timeout', 2)).toBe(2);
    expect(retriesAllowed('rate_limited', 2)).toBe(2);
    expect(retriesAllowed('unavailable', 2)).toBe(2);
    expect(retriesAllowed('invalid_output', 2)).toBe(1);
    expect(retriesAllowed('config', 2)).toBe(0);
    expect(retriesAllowed('blocked', 2)).toBe(0);
  });
});

describe('withRetries', () => {
  const base = { maxRetries: 2, random: () => 0 };

  it('stops after the bound and counts attempts', async () => {
    const sleeps: number[] = [];
    let calls = 0;
    const out = await withRetries(
      () => {
        calls += 1;
        return Promise.resolve(fail('timeout'));
      },
      { ...base, sleep: (ms) => Promise.resolve(void sleeps.push(ms)) },
    );
    expect(calls).toBe(3);
    expect(out.attempts).toBe(3);
    expect(out.result.ok).toBe(false);
    expect(sleeps).toEqual([250, 500]);
  });

  it('retries invalid output once and never retries config or blocked', async () => {
    let calls = 0;
    const sleep = (): Promise<void> => Promise.resolve();
    await withRetries(() => Promise.resolve((calls += 1, fail('invalid_output'))), { ...base, sleep });
    expect(calls).toBe(2);
    calls = 0;
    await withRetries(() => Promise.resolve((calls += 1, fail('config'))), { ...base, sleep });
    expect(calls).toBe(1);
    calls = 0;
    await withRetries(() => Promise.resolve((calls += 1, fail('blocked'))), { ...base, sleep });
    expect(calls).toBe(1);
  });

  it('returns the first success', async () => {
    let calls = 0;
    const out = await withRetries(
      () => Promise.resolve(++calls < 2 ? fail('unavailable') : { ok: true as const, value: 'yes' }),
      { ...base, sleep: () => Promise.resolve() },
    );
    expect(out).toMatchObject({ attempts: 2, result: { ok: true, value: 'yes' } });
  });

  it('stops when shouldStop is true', async () => {
    let calls = 0;
    await withRetries(() => Promise.resolve((calls += 1, fail('timeout'))), {
      ...base,
      sleep: () => Promise.resolve(),
      shouldStop: () => true,
    });
    expect(calls).toBe(1);
  });
});
