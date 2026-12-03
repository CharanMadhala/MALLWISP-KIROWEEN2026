import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AiEnv } from './env';
import { generateStructured } from './generate';
import { buildChain } from './providers';
import { buildExtractionSchema } from './schemas';
import { createFakeFetch, geminiBody, instantSleep, jsonResponse, testPrompt } from './test-support/fake-fetch';
import { loadTaxonomyFixture } from './test-support/fixtures';
import type { AiErrorCode, AiProvider } from './types';

const schema = buildExtractionSchema(loadTaxonomyFixture('taxonomy-mini'));
const GIFT = 'I need a gift';
const prompt = testPrompt('extraction', GIFT);
const validAnswer = JSON.stringify({
  items: [{ name: 'Gift', category: 'gifts.birthday', brands: [], attributes: {}, clarifications: [] }],
  unsupported: [],
});

beforeEach(() => {
  vi.stubGlobal('fetch', () => {
    throw new Error('Tests must not use the real network');
  });
});
afterEach(() => vi.unstubAllGlobals());

function env(partial: Partial<AiEnv> = {}): AiEnv {
  return { provider: 'scripted', rateLimitMax: 20, rateLimitWindowSeconds: 60, timeoutMs: 8000, totalTimeoutMs: 20000, failedClosed: false, ...partial };
}

function stub(name: AiProvider['name'], replies: (() => ReturnType<AiProvider['complete']>)[]): AiProvider & { calls: number } {
  const state = { calls: 0 };
  return Object.assign(state, {
    name,
    model: `${name}-model`,
    complete: () => {
      const reply = replies[Math.min(state.calls, replies.length - 1)];
      state.calls += 1;
      if (reply === undefined) throw new Error('no reply');
      return reply();
    },
  });
}

const fail = (code: AiErrorCode) => () => Promise.resolve({ ok: false as const, error: { code, message: code } });
const answer = (text: string) => () => Promise.resolve({ ok: true as const, text });
const opts = { sleep: instantSleep, random: () => 0 };

describe('buildChain order', () => {
  const full = env({
    provider: 'gemini',
    model: 'm',
    geminiKey: 'k',
    gatewayKey: 'gk',
    gatewayUrl: 'https://gw.example/v1',
    gatewayModel: 'gw-model',
    localBaseUrl: 'http://localhost:11434',
  });
  const fetchImpl = createFakeFetch([]).fetchImpl;

  it('is primary, then Gateway, then scripted', () => {
    expect(buildChain(full, fetchImpl).map((p) => p.name)).toEqual(['gemini', 'gateway', 'scripted']);
  });

  it('skips the Gateway when its variables are missing', () => {
    expect(buildChain({ ...full, gatewayKey: undefined }, fetchImpl).map((p) => p.name)).toEqual(['gemini', 'scripted']);
    expect(buildChain({ ...full, gatewayUrl: undefined }, fetchImpl).map((p) => p.name)).toEqual(['gemini', 'scripted']);
  });

  it('does not repeat the Gateway when it is the primary', () => {
    expect(buildChain({ ...full, provider: 'gateway' }, fetchImpl).map((p) => p.name)).toEqual(['gateway', 'scripted']);
  });

  it('puts local first, then the Gateway if present, then scripted', () => {
    expect(buildChain({ ...full, provider: 'local' }, fetchImpl).map((p) => p.name)).toEqual(['local', 'gateway', 'scripted']);
  });

  it('is only scripted for the scripted or fail-closed environment', () => {
    expect(buildChain(env(), fetchImpl).map((p) => p.name)).toEqual(['scripted']);
    expect(buildChain(env({ gatewayKey: 'gk', gatewayUrl: 'https://gw.example', gatewayModel: 'm' }), fetchImpl).map((p) => p.name)).toEqual(['scripted']);
  });
});

describe('generateStructured', () => {
  it('returns validated data and meta from the first provider', async () => {
    const first = stub('gemini', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [first, stub('scripted', [fail('unavailable')])] });
    expect(result).toMatchObject({ ok: true, meta: { provider: 'gemini', model: 'gemini-model', attempts: 1, fallbackUsed: false } });
  });

  it('falls over to the next provider and reports fallbackUsed', async () => {
    const first = stub('gemini', [fail('rate_limited')]);
    const second = stub('gateway', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [first, second] });
    expect(result).toMatchObject({ ok: true, meta: { provider: 'gateway', fallbackUsed: true, attempts: 4 } });
    expect(first.calls).toBe(3);
    expect(second.calls).toBe(1);
  });

  it('bounds retries: 1 call plus 2 retries per provider, and 1 retry for invalid output', async () => {
    const timeouts = stub('gemini', [fail('timeout')]);
    const bad = stub('gateway', [answer('{"items":"nope"}')]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [timeouts, bad] });
    expect(timeouts.calls).toBe(3);
    expect(bad.calls).toBe(2);
    expect(result).toMatchObject({ ok: false, error: { code: 'invalid_output' } });
  });

  it('does not retry config or blocked errors and moves on', async () => {
    const config = stub('gemini', [fail('config')]);
    const blocked = stub('gateway', [fail('blocked')]);
    const last = stub('scripted', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [config, blocked, last] });
    expect([config.calls, blocked.calls, last.calls]).toEqual([1, 1, 1]);
    expect(result).toMatchObject({ ok: true, meta: { provider: 'scripted', fallbackUsed: true } });
  });

  it('stops live providers at the total deadline but still lets scripted answer', async () => {
    let clock = 0;
    const slow: AiProvider & { calls: number } = Object.assign({ calls: 0 }, {
      name: 'gemini' as const,
      model: 'm',
      complete: () => {
        slow.calls += 1;
        clock += 8000;
        return Promise.resolve({ ok: false as const, error: { code: 'timeout' as const, message: 'timeout' } });
      },
    });
    const gateway = stub('gateway', [answer(validAnswer)]);
    const scripted = stub('scripted', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, now: () => clock, totalTimeoutMs: 20000, chain: [slow, gateway, scripted] });
    expect(slow.calls).toBe(3);
    expect(gateway.calls).toBe(0);
    expect(result).toMatchObject({ ok: true, meta: { provider: 'scripted', fallbackUsed: true } });
  });
  it('shortens an attempt timeout to the time left before the deadline', async () => {
    let seen = 0;
    const probe: AiProvider = { name: 'gemini', model: 'm', complete: (r) => { seen = r.timeoutMs; return Promise.resolve({ ok: true as const, text: validAnswer }); } };
    await generateStructured(schema, prompt, { ...opts, now: () => 0, timeoutMs: 8000, totalTimeoutMs: 3000, chain: [probe] });
    expect(seen).toBe(3000);
  });
  it('never retries the scripted provider', async () => {
    const scripted = stub('scripted', [fail('unavailable')]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [scripted] });
    expect(scripted.calls).toBe(1);
    expect(result).toMatchObject({ ok: false, error: { code: 'unavailable' } });
  });

  it('rejects valid JSON with an unknown category and does not repair it', async () => {
    const bad = JSON.stringify({ items: [{ name: 'x', category: 'made.up', brands: [], attributes: {}, clarifications: [] }], unsupported: [] });
    const result = await generateStructured(schema, prompt, { ...opts, chain: [stub('local', [answer(bad)])] });
    expect(result).toMatchObject({ ok: false, error: { code: 'invalid_output' } });
  });

  it('treats an empty string and non-JSON as invalid_output', async () => {
    expect(await generateStructured(schema, prompt, { ...opts, chain: [stub('local', [answer('')])] })).toMatchObject({ error: { code: 'invalid_output' } });
    expect(await generateStructured(schema, prompt, { ...opts, chain: [stub('local', [answer('```json {} ```')])] })).toMatchObject({ error: { code: 'invalid_output' } });
  });

  it('recovers when invalid output is followed by a good answer', async () => {
    const flaky = stub('local', [answer('{}'), answer(validAnswer)]);
    expect(await generateStructured(schema, prompt, { ...opts, chain: [flaky] })).toMatchObject({ ok: true, meta: { attempts: 2, fallbackUsed: false } });
  });

  it('returns a config error for an empty chain', async () => {
    expect(await generateStructured(schema, prompt, { ...opts, chain: [] })).toMatchObject({ ok: false, error: { code: 'config' } });
  });

  it('stops without calling providers when the client already left', async () => {
    const controller = new AbortController();
    controller.abort();
    const first = stub('gemini', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [first], signal: controller.signal });
    expect(first.calls).toBe(0);
    expect(result).toMatchObject({ ok: false, error: { code: 'unavailable' } });
  });

  it('does not retry after the client leaves mid-request', async () => {
    const controller = new AbortController();
    const first = stub('gemini', [() => (controller.abort(), fail('timeout')())]);
    const second = stub('scripted', [answer(validAnswer)]);
    const result = await generateStructured(schema, prompt, { ...opts, chain: [first, second], signal: controller.signal });
    expect(first.calls).toBe(1);
    expect(second.calls).toBe(0);
    expect(result).toMatchObject({ ok: false });
  });
});

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe('end to end through fake fetch and the real chain', () => {
  it('Gemini 500 three times, Gateway answers', async () => {
    const environment = env({ provider: 'gemini', model: 'm', geminiKey: 'k', gatewayKey: 'gk', gatewayUrl: 'https://gw.example/v1', gatewayModel: 'gw-model' });
    // One fake serves both providers: route by URL.
    const routed = createFakeFetch([
      (url) => (url.includes('googleapis') ? new Response('x', { status: 500 }) : jsonResponse(geminiBody(validAnswer))),
    ], true);
    const result = await generateStructured(schema, prompt, { ...opts, chain: buildChain(environment, routed.fetchImpl) });
    expect(result).toMatchObject({ ok: true, meta: { provider: 'gateway', fallbackUsed: true } });
    expect(routed.calls.filter((c) => c.url.includes('googleapis'))).toHaveLength(3);
  });

  it('Gemini key disabled (401), Gateway answers on its first try (decision 0033)', async () => {
    const environment = env({ provider: 'gemini', model: 'm', geminiKey: 'k', gatewayKey: 'gk', gatewayUrl: 'https://gw.example/.netlify/ai', gatewayModel: 'gw-model' });
    const routed = createFakeFetch([
      (url) => (url.includes('googleapis') ? new Response('no', { status: 401 }) : jsonResponse(geminiBody(validAnswer))),
    ], true);
    const result = await generateStructured(schema, prompt, { ...opts, chain: buildChain(environment, routed.fetchImpl) });
    expect(result).toMatchObject({ ok: true, meta: { provider: 'gateway', model: 'gw-model', fallbackUsed: true } });
    expect(routed.calls.filter((c) => c.url.includes('googleapis'))).toHaveLength(1);
    expect(routed.calls.at(-1)?.url).toBe('https://gw.example/.netlify/ai/v1beta/models/gw-model:generateContent');
  });

  it('every live provider fails, scripted answers the recorded input, fallbackUsed is true', async () => {
    const down = createFakeFetch(['network-error'], true);
    const environment = env({ provider: 'gemini', model: 'm', geminiKey: 'k' });
    const result = await generateStructured(schema, testPrompt('extraction', GIFT), { ...opts, chain: buildChain(environment, down.fetchImpl) });
    expect(result).toMatchObject({ ok: true, meta: { provider: 'scripted', fallbackUsed: true } });
  });

  it('every provider fails and scripted has no answer: typed failure', async () => {
    const down = createFakeFetch([jsonResponse(geminiBody('{}'))], true);
    const environment = env({ provider: 'gemini', model: 'm', geminiKey: 'k' });
    const result = await generateStructured(schema, testPrompt('extraction', 'never recorded'), { ...opts, chain: buildChain(environment, down.fetchImpl) });
    expect(result).toMatchObject({ ok: false, error: { code: 'unavailable' } });
  });

  it('the recorded demo answers validate against the test taxonomy', async () => {
    const demo = 'I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000.';
    const result = await generateStructured(schema, testPrompt('extraction', demo), { ...opts, chain: buildChain(env(), createFakeFetch([]).fetchImpl) });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.items.map((i) => i.category)).toEqual(['footwear.running-shoes', 'apparel.formal-shirts', 'gifts.birthday']);
  });
});
