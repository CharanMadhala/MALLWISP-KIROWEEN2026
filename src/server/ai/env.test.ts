import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadAiEnv } from './env';

afterEach(() => vi.restoreAllMocks());

describe('loadAiEnv', () => {
  it('fails closed to scripted when nothing is set, and logs one line without values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const env = loadAiEnv({});
    expect(env.provider).toBe('scripted');
    expect(env.failedClosed).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('fails closed for an unknown provider name', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(loadAiEnv({ AI_PROVIDER: 'openai' }).provider).toBe('scripted');
  });

  it('keeps the Gateway model separate from the primary model', () => {
    const base = { NETLIFY_AI_GATEWAY_KEY: 'k', NETLIFY_AI_GATEWAY_URL: 'https://gw.example/v1' };
    const fallback = loadAiEnv({ AI_PROVIDER: 'gemini', AI_MODEL: 'gemini-x', MALLWISP_GEMINI_API_KEY: 'k', ...base });
    expect(fallback.gatewayModel).toBeUndefined();
    expect(loadAiEnv({ AI_PROVIDER: 'gemini', AI_MODEL: 'gemini-x', MALLWISP_GEMINI_API_KEY: 'k', AI_GATEWAY_MODEL: 'gw', ...base }).gatewayModel).toBe('gw');
    expect(loadAiEnv({ AI_PROVIDER: 'gateway', AI_MODEL: 'gw-primary', ...base })).toMatchObject({ provider: 'gateway', gatewayModel: 'gw-primary' });
  });
  it('reads the total timeout with a default and bounds', () => {
    expect(loadAiEnv({}).totalTimeoutMs).toBe(20000);
    expect(loadAiEnv({ AI_TOTAL_TIMEOUT_MS: '30000' }).totalTimeoutMs).toBe(30000);
    expect(loadAiEnv({ AI_TOTAL_TIMEOUT_MS: '999999' }).totalTimeoutMs).toBe(20000);
  });
  it('fails closed when a live provider lacks its key or model', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(loadAiEnv({ AI_PROVIDER: 'gemini', AI_MODEL: 'm' }).provider).toBe('scripted');
    expect(loadAiEnv({ AI_PROVIDER: 'gemini', MALLWISP_GEMINI_API_KEY: 'k' }).provider).toBe('scripted');
    expect(loadAiEnv({ AI_PROVIDER: 'local', AI_MODEL: 'm', LOCAL_AI_BASE_URL: 'not a url' }).provider).toBe('scripted');
    expect(loadAiEnv({ AI_PROVIDER: 'gateway', AI_MODEL: 'm', NETLIFY_AI_GATEWAY_KEY: 'k' }).provider).toBe('scripted');
  });

  it('treats blank values as missing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const env = loadAiEnv({ AI_PROVIDER: '', AI_MODEL: '  ', MALLWISP_GEMINI_API_KEY: '' });
    expect(env.provider).toBe('scripted');
    expect(env.geminiKey).toBeUndefined();
    expect(env.model).toBeUndefined();
  });

  it('accepts scripted without a log line', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const env = loadAiEnv({ AI_PROVIDER: 'scripted' });
    expect(env).toMatchObject({ provider: 'scripted', failedClosed: false });
    expect(warn).not.toHaveBeenCalled();
  });

  it('accepts complete live configurations', () => {
    const gemini = loadAiEnv({ AI_PROVIDER: 'gemini', AI_MODEL: 'm', MALLWISP_GEMINI_API_KEY: 'k' });
    expect(gemini).toMatchObject({ provider: 'gemini', model: 'm', geminiKey: 'k', failedClosed: false });
    const local = loadAiEnv({ AI_PROVIDER: 'local', AI_MODEL: 'm', LOCAL_AI_BASE_URL: 'http://localhost:11434' });
    expect(local.provider).toBe('local');
  });

  it('uses the documented defaults and ignores bad numbers', () => {
    const env = loadAiEnv({ AI_PROVIDER: 'scripted' });
    expect(env).toMatchObject({ rateLimitMax: 20, rateLimitWindowSeconds: 60, timeoutMs: 8000 });
    const bad = loadAiEnv({
      AI_PROVIDER: 'scripted',
      AI_RATE_LIMIT_MAX_REQUESTS: 'many',
      AI_RATE_LIMIT_WINDOW_SECONDS: '-4',
      AI_TIMEOUT_MS: '3',
    });
    expect(bad).toMatchObject({ rateLimitMax: 20, rateLimitWindowSeconds: 60, timeoutMs: 8000 });
    const custom = loadAiEnv({ AI_PROVIDER: 'scripted', AI_RATE_LIMIT_MAX_REQUESTS: '5', AI_RATE_LIMIT_WINDOW_SECONDS: '10' });
    expect(custom).toMatchObject({ rateLimitMax: 5, rateLimitWindowSeconds: 10 });
  });

  it('never logs the key', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    loadAiEnv({ AI_PROVIDER: 'gemini', MALLWISP_GEMINI_API_KEY: 'SECRET-KEY-123' });
    expect(JSON.stringify(warn.mock.calls)).not.toContain('SECRET-KEY-123');
  });
});
