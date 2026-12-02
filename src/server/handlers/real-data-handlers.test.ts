// Handlers against the committed dataset (roadmap I-17a). Scripted provider only; no network.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AiEnv } from '../ai/env';
import { createAiDeps } from '../ai/runtime';
import { loadKnownIds, loadTaxonomy } from '../ai/taxonomy-source';
import { createFakeFetch, instantSleep } from '../ai/test-support/fake-fetch';
import recorded from '../prompts/fixtures/recorded-examples.json';

import { createExtractHandler } from './extract';
import { createHealthHandler } from './health';
import { createLocationHandler } from './location';

const categories = Object.values(import.meta.glob<unknown>('/data/mall/hollow-moon/categories.json', { eager: true, import: 'default' }))[0];
const landmarks = Object.values(import.meta.glob<unknown>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' }))[0];
const stores = Object.values(import.meta.glob<unknown>('/data/mall/hollow-moon/stores.json', { eager: true, import: 'default' }))[0];
const wrappers = import.meta.glob<string>('/netlify/functions/*.mts', { query: '?raw', import: 'default', eager: true });

const ENV: AiEnv = { provider: 'scripted', rateLimitMax: 50, rateLimitWindowSeconds: 60, timeoutMs: 8000, totalTimeoutMs: 20000, failedClosed: false };
const taxonomy = loadTaxonomy(categories);
const knownIds = loadKnownIds(landmarks, stores);
const deps = () =>
  createAiDeps({}, { env: ENV, fetchImpl: createFakeFetch([]).fetchImpl, taxonomy, knownIds, sleep: instantSleep, random: () => 0 });
const post = (body: unknown): Request => new Request('https://example.test/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.stubGlobal('fetch', () => {
    throw new Error('Tests must not use the real network');
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('taxonomy source', () => {
  it('loads the real categories and rejects broken data', () => {
    expect(taxonomy?.categories.length).toBeGreaterThan(5);
    expect(loadTaxonomy({ categories: [] })).toBeUndefined();
    expect(loadTaxonomy(null)).toBeUndefined();
  });
  it('collects landmark and store ids', () => {
    expect(knownIds.has('LM-LGF-P-B12')).toBe(true);
    expect(knownIds.has('ST-FF-001')).toBe(true);
    expect(knownIds.has('LM-FF-LIFT-99')).toBe(false);
    expect(loadKnownIds(undefined, 5).size).toBe(0);
  });
});

describe('handlers with the real taxonomy', () => {
  it('extracts the demo prompt into known categories', async () => {
    const response = await createExtractHandler(deps())(post({ kind: 'extract', sessionId: 'session-0001', text: recorded.extraction.input }));
    const json = (await response.json()) as { ok: boolean; data: { result: { items: { category: string }[] } } };
    expect(json.ok).toBe(true);
    const known = new Set(taxonomy?.categories.map((c) => c.id));
    for (const item of json.data.result.items) expect(known.has(item.category) || item.category === 'unsupported').toBe(true);
  });

  it('reports the taxonomy as loaded', async () => {
    const response = await createHealthHandler(deps())(new Request('https://example.test/api'));
    const json = (await response.json()) as { data: { taxonomyLoaded: boolean } };
    expect(json.data.taxonomyLoaded).toBe(true);
  });

  it('answers a location call with real landmark ids and rejects ids outside the dataset', async () => {
    const body = { sessionId: 'session-0001', attemptKey: 'a1', text: recorded.location.input, candidates: recorded.location.candidates };
    expect((await createLocationHandler(deps())(post(body))).status).toBe(200);
    const bad = { ...body, attemptKey: 'a2', candidates: [{ id: 'LM-FF-LIFT-99', name: 'Ghost lift', floor: 'FF' }] };
    expect((await createLocationHandler(deps())(post(bad))).status).toBe(400);
  });
});

describe('netlify wrappers', () => {
  it('extract and health pass the real taxonomy, location passes known ids', () => {
    expect(wrappers['/netlify/functions/extract.mts']).toMatch(/loadTaxonomy\(categories\)/);
    expect(wrappers['/netlify/functions/health.mts']).toMatch(/loadTaxonomy\(categories\)/);
    expect(wrappers['/netlify/functions/location.mts']).toMatch(/loadKnownIds\(landmarks, stores\)/);
    expect(wrappers['/netlify/functions/extract.mts']).toMatch(/categories\.json/);
  });
});
