// Test-only fake `fetch`. No test in this folder may use the real network.
import type { FetchLike } from '../http';
import type { Prompt } from '../types';

export type FetchStep = Response | 'hang' | 'network-error' | ((url: string, init: RequestInit) => Response);

export interface FakeFetch {
  fetchImpl: FetchLike;
  calls: { url: string; init: RequestInit }[];
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/** Plays the steps in order, one per call. The last step repeats if `repeatLast` is true. */
export function createFakeFetch(steps: FetchStep[], repeatLast = false): FakeFetch {
  const calls: FakeFetch['calls'] = [];
  const fetchImpl: FetchLike = (url, init) => {
    calls.push({ url, init });
    const index = Math.min(calls.length - 1, repeatLast ? steps.length - 1 : calls.length - 1);
    const step = steps[index];
    if (step === undefined) return Promise.reject(new Error('Fake fetch has no step left'));
    if (step === 'network-error') return Promise.reject(new TypeError('network down'));
    if (step === 'hang') {
      return new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
      });
    }
    if (typeof step === 'function') return Promise.resolve(step(url, init));
    return Promise.resolve(step.clone());
  };
  return { fetchImpl, calls };
}

export function geminiBody(text: string): unknown {
  return { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] };
}

export function openAiBody(content: string): unknown {
  return { choices: [{ message: { role: 'assistant', content } }] };
}

export function testPrompt(name: string, input: string): Prompt {
  return { name, version: 'test-1', system: 'system text', user: `user text: ${input}`, input };
}

export const instantSleep = (): Promise<void> => Promise.resolve();
