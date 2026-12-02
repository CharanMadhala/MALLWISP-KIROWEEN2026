import { describe, expect, it } from 'vitest';
import { createHttpAssistantService, createRandomId } from './http-service';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const answer = {
  ok: true,
  data: {
    result: {
      items: [
        { name: 'Running shoes', category: 'footwear.running-shoes', brands: ['Nike'], budgetRupees: 4000, attributes: {}, clarifications: [] },
        { name: 'Gift', category: 'gifts.birthday', brands: [], attributes: {}, clarifications: ['Who is it for?'] },
        { name: 'Pet food', category: 'unsupported', brands: [], attributes: {}, clarifications: [] },
      ],
      unsupported: ['Moon dust'],
    },
    meta: {},
    promptVersion: 'x',
  },
};

function recorder(body: unknown) {
  const calls: { url: string; body: unknown }[] = [];
  const fetchFn = (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(typeof init.body === 'string' ? init.body : 'null') as unknown });
    return Promise.resolve(jsonResponse(body));
  };
  return { calls, fetchFn };
}

function service(fetchFn: (input: string, init: RequestInit) => Promise<Response>, timeoutMs?: number) {
  return createHttpAssistantService({ fetchFn, sessionId: 'session-123456', ...(timeoutMs !== undefined ? { timeoutMs } : {}) });
}

describe('http assistant service', () => {
  it('posts the extract request and maps items, questions and unmatched entries', async () => {
    const { calls, fetchFn } = recorder(answer);
    const outcome = await service(fetchFn).extract('shoes');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('/.netlify/functions/extract');
    expect(calls[0]?.body).toEqual({ kind: 'extract', sessionId: 'session-123456', text: 'shoes' });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.items.map((i) => [i.id, i.name, i.category, i.flagged])).toEqual([
      ['item-1', 'Running shoes', 'footwear.running-shoes', false],
      ['item-2', 'Gift', 'gifts.birthday', false],
      ['item-3', 'Pet food', 'unsupported', true],
      ['item-4', 'Moon dust', 'unsupported', true],
    ]);
    expect(outcome.items[0]?.budgetRupees).toBe(4000);
    expect(outcome.questions).toEqual({ 'item-2': ['Who is it for?'] });
  });

  it('sends a clarification and keeps the item id', async () => {
    const reply = { ok: true, data: { result: { items: [{ name: 'Gift', category: 'gifts.birthday', brands: [], budgetRupees: 2000, attributes: { recipient: 'her' }, clarifications: [] }], unsupported: [] } } };
    const { calls, fetchFn } = recorder(reply);
    const outcome = await service(fetchFn).clarify(
      { id: 'item-7', name: 'Gift', category: 'gifts.birthday', brands: [], attributes: {}, flagged: false, source: 'ai' },
      'for my sister',
    );
    expect(calls[0]?.body).toEqual({
      kind: 'clarify',
      sessionId: 'session-123456',
      itemKey: 'item-7',
      itemText: 'Gift',
      answer: 'for my sister',
    });
    expect(outcome).toMatchObject({ ok: true, item: { id: 'item-7', budgetRupees: 2000, attributes: { recipient: 'her' } } });
  });

  it.each([
    ['config', 503, 'unavailable'],
    ['rate_limited', 429, 'rate_limited'],
    ['timeout', 504, 'timeout'],
    ['blocked', 422, 'blocked'],
    ['bad_request', 400, 'bad_request'],
    ['payload_too_large', 413, 'bad_request'],
    ['invalid_output', 502, 'invalid'],
    ['something_new', 500, 'unavailable'],
  ])('maps the %s error code to %s', async (code, status, reason) => {
    const outcome = await service(() => Promise.resolve(jsonResponse({ ok: false, error: { code, message: 'x' } }, status))).extract('a');
    expect(outcome).toEqual({ ok: false, reason });
  });

  it('treats a network error as unavailable', async () => {
    const outcome = await service(() => Promise.reject(new TypeError('Failed to fetch'))).extract('a');
    expect(outcome).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('treats an HTML page (a single-page-app fallback) as unavailable', async () => {
    const html = new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } });
    expect(await service(() => Promise.resolve(html)).extract('a')).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('rejects an answer that fails the client check', async () => {
    const bad = { ok: true, data: { result: { items: [{ name: '', category: 'x', brands: [], attributes: {}, clarifications: [] }], unsupported: [] } } };
    expect(await service(() => Promise.resolve(jsonResponse(bad))).extract('a')).toEqual({ ok: false, reason: 'invalid' });
    const tooMany = { ok: true, data: { result: { items: Array.from({ length: 21 }, () => ({ name: 'a', category: 'x.y', brands: [], attributes: {}, clarifications: [] })), unsupported: [] } } };
    expect(await service(() => Promise.resolve(jsonResponse(tooMany))).extract('a')).toEqual({ ok: false, reason: 'invalid' });
  });

  it('times out and aborts the request', async () => {
    let aborted = false;
    const fetchFn = (_input: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          aborted = true;
          reject(new DOMException('aborted', 'AbortError'));
        });
      });
    const outcome = await service(fetchFn, 20).extract('a');
    expect(outcome).toEqual({ ok: false, reason: 'timeout' });
    expect(aborted).toBe(true);
  });

  it('drops a budget outside the allowed range instead of failing', async () => {
    const odd = { ok: true, data: { result: { items: [{ name: 'Car', category: 'x.y', brands: [], budgetRupees: 5e9, attributes: {}, clarifications: [] }], unsupported: [] } } };
    const outcome = await service(() => Promise.resolve(jsonResponse(odd))).extract('a');
    expect(outcome.ok && outcome.items[0]?.budgetRupees).toBeUndefined();
  });
});

describe('createRandomId', () => {
  it('uses randomUUID when the context is secure', () => {
    expect(createRandomId({ randomUUID: () => 'abc-123', getRandomValues: ((a: Uint8Array) => a) as Crypto['getRandomValues'] })).toBe('abc-123');
  });
  it('falls back to getRandomValues on plain HTTP, where randomUUID is missing', () => {
    const id = createRandomId({ getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) });
    expect(id).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(id).not.toBe(createRandomId({ getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) }));
  });
});
