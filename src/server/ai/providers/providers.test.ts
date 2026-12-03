import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeFetch, geminiBody, jsonResponse, openAiBody, testPrompt } from '../test-support/fake-fetch';
import type { ProviderRequest } from '../types';

import { createGatewayProvider } from './gateway';
import { createGeminiProvider } from './gemini';
import { createLocalProvider } from './local';
import { createScriptedProvider } from './scripted';

const request: ProviderRequest = {
  prompt: testPrompt('extraction', 'running shoes'),
  schemaName: 'extraction',
  jsonSchema: { type: 'object' },
  timeoutMs: 8000,
};

beforeEach(() => {
  vi.stubGlobal('fetch', () => {
    throw new Error('Tests must not use the real network');
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

interface Case {
  name: string;
  make: (steps: Parameters<typeof createFakeFetch>[0]) => { provider: ReturnType<typeof createGeminiProvider>; fake: ReturnType<typeof createFakeFetch> };
  success: unknown;
}

const cases: Case[] = [
  {
    name: 'gemini',
    success: geminiBody('{"ok":1}'),
    make: (steps) => {
      const fake = createFakeFetch(steps);
      return { fake, provider: createGeminiProvider({ apiKey: 'KEY-GEMINI', model: 'm1', fetchImpl: fake.fetchImpl }) };
    },
  },
  {
    name: 'gateway',
    success: geminiBody('{"ok":1}'),
    make: (steps) => {
      const fake = createFakeFetch(steps);
      return { fake, provider: createGatewayProvider({ apiKey: 'KEY-GATEWAY', baseUrl: 'https://gw.example/v1/', model: 'm1', fetchImpl: fake.fetchImpl }) };
    },
  },
  {
    name: 'local',
    success: openAiBody('{"ok":1}'),
    make: (steps) => {
      const fake = createFakeFetch(steps);
      return { fake, provider: createLocalProvider({ baseUrl: 'http://localhost:11434/', model: 'm1', fetchImpl: fake.fetchImpl }) };
    },
  },
];

describe.each(cases)('$name provider (fake fetch)', ({ make, success, name }) => {
  it('returns the model text on success', async () => {
    const { provider } = make([jsonResponse(success)]);
    expect(await provider.complete(request)).toEqual({ ok: true, text: '{"ok":1}' });
    expect(provider.name).toBe(name);
  });

  it('maps 429 to rate_limited', async () => {
    const { provider } = make([new Response('slow down', { status: 429 })]);
    expect(await provider.complete(request)).toMatchObject({ ok: false, error: { code: 'rate_limited' } });
  });

  it('maps 500 and a network error to unavailable', async () => {
    expect(await make([new Response('x', { status: 500 })]).provider.complete(request)).toMatchObject({ error: { code: 'unavailable' } });
    expect(await make(['network-error']).provider.complete(request)).toMatchObject({ error: { code: 'unavailable' } });
  });

  it('maps 401 to config', async () => {
    const result = await make([new Response('no', { status: 401 })]).provider.complete(request);
    expect(result).toMatchObject({ ok: false, error: { code: 'config' } });
  });

  it('times out with an AbortController after timeoutMs', async () => {
    vi.useFakeTimers();
    const { provider, fake } = make(['hang']);
    const pending = provider.complete({ ...request, timeoutMs: 8000 });
    await vi.advanceTimersByTimeAsync(7999);
    expect(fake.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2);
    expect(await pending).toMatchObject({ ok: false, error: { code: 'timeout' } });
  });

  it('reports malformed JSON and unexpected shapes as invalid_output', async () => {
    expect(await make([new Response('not json {', { status: 200 })]).provider.complete(request)).toMatchObject({ error: { code: 'invalid_output' } });
    expect(await make([jsonResponse({ hello: 'world' })]).provider.complete(request)).toMatchObject({ error: { code: 'invalid_output' } });
  });

  it('reports an empty string as invalid_output', async () => {
    const empty = name === 'local' ? openAiBody('') : geminiBody('');
    expect(await make([jsonResponse(empty)]).provider.complete(request)).toMatchObject({ error: { code: 'invalid_output' } });
  });

  it('stops when the caller aborts', async () => {
    const { provider } = make(['hang']);
    const controller = new AbortController();
    const pending = provider.complete({ ...request, signal: controller.signal });
    controller.abort();
    expect(await pending).toMatchObject({ ok: false, error: { code: 'unavailable' } });
  });

  it('sends the key only in a header and never in the URL or body text of an error', async () => {
    const { provider, fake } = make([new Response('x', { status: 500 })]);
    const result = await provider.complete(request);
    const call = fake.calls[0];
    expect(call?.url).not.toMatch(/KEY-/);
    expect(JSON.stringify(result)).not.toMatch(/KEY-/);
    if (name !== 'local') expect(JSON.stringify(call?.init.headers)).toMatch(/KEY-/);
  });
});

describe('provider specifics', () => {
  it('gemini uses the model in the path, the key header and JSON mode', async () => {
    const { provider, fake } = cases[0]?.make([jsonResponse(geminiBody('{}'))]) ?? (() => { throw new Error('case'); })();
    await provider.complete(request);
    const call = fake.calls[0];
    expect(call?.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent');
    expect(call?.init.headers).toMatchObject({ 'x-goog-api-key': 'KEY-GEMINI' });
    expect(JSON.stringify(call?.init.body)).toContain('application/json');
  });

  it('gemini maps a block reason and a safety finish to blocked', async () => {
    const blocked = createFakeFetch([jsonResponse({ promptFeedback: { blockReason: 'OTHER' } })]);
    const p = createGeminiProvider({ apiKey: 'k', model: 'm', fetchImpl: blocked.fetchImpl });
    expect(await p.complete(request)).toMatchObject({ error: { code: 'blocked' } });
    const safety = createFakeFetch([jsonResponse({ candidates: [{ finishReason: 'SAFETY' }] })]);
    const p2 = createGeminiProvider({ apiKey: 'k', model: 'm', fetchImpl: safety.fetchImpl });
    expect(await p2.complete(request)).toMatchObject({ error: { code: 'blocked' } });
  });

  it('gateway uses the Gemini REST path on the Gateway URL with the Gemini schema (decision 0033)', async () => {
    const gw = cases[1]?.make([jsonResponse(geminiBody('{}'))]);
    await gw?.provider.complete({ ...request, jsonSchema: { type: 'object', properties: { a: { type: 'string', maxLength: 3 } } } });
    const call = gw?.fake.calls[0];
    expect(call?.url).toBe('https://gw.example/v1/v1beta/models/m1:generateContent');
    expect(call?.init.headers).toMatchObject({ 'x-goog-api-key': 'KEY-GATEWAY' });
    expect(JSON.stringify(call?.init.headers)).not.toContain('authorization');
    const sent = call?.init.body;
    expect(typeof sent === 'string' ? sent : '').not.toContain('maxLength');
  });

  it('local uses the OpenAI chat completions path', async () => {
    const lo = cases[2]?.make([jsonResponse(openAiBody('{}'))]);
    await lo?.provider.complete(request);
    expect(lo?.fake.calls[0]?.url).toBe('http://localhost:11434/v1/chat/completions');
    expect(JSON.stringify(lo?.fake.calls[0]?.init.headers)).not.toContain('authorization');
  });
});

describe('scripted provider', () => {
  const provider = createScriptedProvider();

  it('answers the fixed demo prompt, ignoring case, spacing and punctuation', async () => {
    const input = 'I NEED  running shoes under ₹4,000 preferably Nike or Adidas;  a formal shirt for office and a birthday gift under ₹2,000';
    const result = await provider.complete({ ...request, prompt: testPrompt('extraction', input) });
    expect(result.ok).toBe(true);
    if (result.ok) expect(JSON.parse(result.text)).toMatchObject({ items: [{ name: 'Running shoes' }, { name: 'Formal shirt' }, { name: 'Birthday gift' }] });
  });

  it('answers the other recorded examples', async () => {
    for (const [name, input] of [
      ['extraction', 'I need a gift'],
      ['clarification', 'Gift | for my sister, under 2000 rupees'],
      ['extraction', 'I want a unicorn saddle'],
      ['location', 'I am near the lift'],
    ] as const) {
      expect((await provider.complete({ ...request, prompt: testPrompt(name, input) })).ok).toBe(true);
    }
  });

  it('is unavailable for unknown input and for the right text under the wrong prompt', async () => {
    expect(await provider.complete({ ...request, prompt: testPrompt('extraction', 'something else') })).toMatchObject({ error: { code: 'unavailable' } });
    expect(await provider.complete({ ...request, prompt: testPrompt('location', 'I need a gift') })).toMatchObject({ error: { code: 'unavailable' } });
  });

  it('is deterministic', async () => {
    const prompt = testPrompt('extraction', 'I need a gift');
    expect(await provider.complete({ ...request, prompt })).toEqual(await provider.complete({ ...request, prompt }));
  });
});
