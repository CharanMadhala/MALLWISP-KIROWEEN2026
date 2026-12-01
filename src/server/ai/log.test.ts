import { afterEach, describe, expect, it, vi } from 'vitest';

import { logAi } from './log';
import type { AiLogEvent } from './log';

afterEach(() => vi.restoreAllMocks());

describe('logAi', () => {
  it('writes only allow-listed fields', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const event = { event: 'x', provider: 'gemini', apiKey: 'SECRET', userText: 'my shopping list', headers: { a: 1 } } as unknown as AiLogEvent;
    logAi(event);
    const line = String(info.mock.calls[0]?.[0]);
    expect(line).toContain('"provider":"gemini"');
    expect(line).not.toContain('SECRET');
    expect(line).not.toContain('shopping list');
    expect(line).not.toContain('headers');
  });

  it('uses warn when there is an error code and truncates long values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    logAi({ event: 'e', code: 'timeout', schema: 'a'.repeat(500), attempt: 2, ms: Number.NaN });
    const parsed = JSON.parse(String(warn.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(String(parsed['schema']).length).toBe(64);
    expect(parsed['attempt']).toBe(2);
    expect(parsed).not.toHaveProperty('ms');
  });
});
