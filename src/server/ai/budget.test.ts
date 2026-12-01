import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCallBudget } from './budget';

afterEach(() => vi.restoreAllMocks());

describe('call budget', () => {
  it('caps all sessions together, so new session IDs cannot bypass the limit', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let t = 0;
    const budget = createCallBudget({ globalMax: 3, globalWindowMs: 1000, now: () => t });
    for (const id of ['aaaaaaaa', 'bbbbbbbb', 'cccccccc']) expect(budget.consume(id, { type: 'extraction' }).ok).toBe(true);
    expect(budget.consume('dddddddd', { type: 'extraction' })).toEqual({ ok: false, reason: 'global' });
    t = 1001;
    expect(budget.consume('dddddddd', { type: 'extraction' }).ok).toBe(true);
  });
  it('gives the global slot back on refund', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const budget = createCallBudget({ globalMax: 1, globalWindowMs: 1000, now: () => 0 });
    const first = budget.consume('aaaaaaaa', { type: 'extraction' });
    if (first.ok) first.refund();
    expect(budget.consume('bbbbbbbb', { type: 'extraction' }).ok).toBe(true);
  });
  it('allows 1 extraction per session and counts sessions separately', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const budget = createCallBudget();
    expect(budget.consume('s1', { type: 'extraction' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'extraction' }).ok).toBe(false);
    expect(budget.consume('s2', { type: 'extraction' }).ok).toBe(true);
  });

  it('allows 2 clarifications per item, counted per item', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const budget = createCallBudget();
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(false);
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'b' }).ok).toBe(true);
  });

  it('allows 1 location call per attempt', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const budget = createCallBudget();
    expect(budget.consume('s1', { type: 'location', attemptKey: 'x' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'location', attemptKey: 'x' }).ok).toBe(false);
    expect(budget.consume('s1', { type: 'location', attemptKey: 'y' }).ok).toBe(true);
  });

  it('gives a call back on refund', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const budget = createCallBudget();
    const first = budget.consume('s1', { type: 'extraction' });
    if (first.ok) first.refund();
    expect(budget.consume('s1', { type: 'extraction' }).ok).toBe(true);
    const c = budget.consume('s1', { type: 'clarification', itemKey: 'a' });
    if (c.ok) c.refund();
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(true);
    expect(budget.consume('s1', { type: 'clarification', itemKey: 'a' }).ok).toBe(false);
  });

  it('logs counts without the session id', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    createCallBudget().consume('secret-session-id', { type: 'extraction' });
    expect(String(info.mock.calls[0]?.[0])).toContain('"kind":"extraction"');
    expect(JSON.stringify(info.mock.calls)).not.toContain('secret-session-id');
  });
});
