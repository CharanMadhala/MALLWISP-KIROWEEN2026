import { describe, expect, it } from 'vitest';
import { createHttpLocationService } from './location-service';
import { testIndex } from './test-index';

const shortlist = [...testIndex.byId.values()].slice(0, 2);
const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)));
const make = (fetchFn: (u: string, i: RequestInit) => Promise<Response>, timeoutMs = 50) =>
  createHttpLocationService({ fetchFn, sessionId: 'session-12345678', timeoutMs });

describe('http location service', () => {
  it('posts the text and the shortlist and returns a validated result', async () => {
    let body: { candidates: { id: string }[]; attemptKey: string } | undefined;
    const id = shortlist[0]?.id ?? '';
    const service = make((_u, init) => {
      body = JSON.parse(typeof init.body === 'string' ? init.body : '{}') as typeof body;
      return json({ ok: true, data: { result: { candidates: [{ id, confidence: 'exact' }] } } });
    });
    const out = await service.interpret('near it', shortlist, 'a1');
    expect(out).toEqual({ ok: true, result: { candidates: [{ id, confidence: 'exact' }] } });
    expect(body?.attemptKey).toBe('a1');
    expect(body?.candidates.map((c) => c.id)).toEqual(shortlist.map((c) => c.id));
  });

  it.each([
    ['a rate limit', { ok: false, error: { code: 'rate_limited' } }, 'rate_limited'],
    ['a timeout code', { ok: false, error: { code: 'timeout' } }, 'timeout'],
    ['bad output', { ok: true, data: { result: { candidates: 'x' } } }, 'invalid'],
    ['a non-envelope', { hello: 1 }, 'unavailable'],
  ])('maps %s to a typed failure', async (_n, body, reason) => {
    const out = await make(() => json(body)).interpret('x', shortlist, 'a1');
    expect(out).toEqual({ ok: false, reason });
  });

  it('maps a non-JSON page and a network error to unavailable, and a hang to timeout', async () => {
    expect(await make(() => Promise.resolve(new Response('<html>'))).interpret('x', shortlist, 'a')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await make(() => Promise.reject(new Error('net'))).interpret('x', shortlist, 'a')).toEqual({ ok: false, reason: 'unavailable' });
    const hang = (_u: string, init: RequestInit) =>
      new Promise<Response>((_res, rej) => {
        init.signal?.addEventListener('abort', () => {
          rej(new Error('abort'));
        });
      });
    expect(await make(hang, 20).interpret('x', shortlist, 'a')).toEqual({ ok: false, reason: 'timeout' });
  });
});
