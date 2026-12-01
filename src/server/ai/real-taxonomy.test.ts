// Real-data checks for the AI layer (roadmap I-06): the committed taxonomy, the extraction schema
// built from it and the recorded scripted answers. Nothing here calls a model.
import { describe, expect, it } from 'vitest';

import { createScriptedProvider } from './providers/scripted';
import { buildExtractionSchema, buildLocationSchema } from './schemas';
import { parseTaxonomy } from './taxonomy';

const categoryFiles = import.meta.glob<unknown>('/data/mall/hollow-moon/categories.json', { eager: true, import: 'default' });
const landmarkFiles = import.meta.glob<{ landmarks: { id: string }[] }>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' });

const rawTaxonomy = Object.values(categoryFiles)[0];
const parsed = parseTaxonomy(structuredClone(rawTaxonomy));
if (!parsed.ok) throw new Error(`categories.json rejected: ${parsed.message}`);
const taxonomy = parsed.taxonomy;
const landmarkIds = (Object.values(landmarkFiles)[0]?.landmarks ?? []).map((l) => l.id);

describe('categories.json with the AI taxonomy parser', () => {
  it('contains the categories the scripted answers use', () => {
    const ids = taxonomy.categories.map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['footwear.running-shoes', 'apparel.formal-shirts', 'gifts.birthday']));
  });

  it('builds an extraction schema that accepts a real category and rejects an invented one', () => {
    const { zod } = buildExtractionSchema(taxonomy);
    const item = { name: 'Running shoes', category: 'footwear.running-shoes', brands: ['Nike'], attributes: { gender: 'men' }, clarifications: [] };
    expect(zod.safeParse({ items: [item], unsupported: [] }).success).toBe(true);
    expect(zod.safeParse({ items: [{ ...item, category: 'footwear.hoverboards' }], unsupported: [] }).success).toBe(false);
    expect(zod.safeParse({ items: [{ ...item, attributes: { gender: 'robots' } }], unsupported: [] }).success).toBe(false);
  });
});

describe('scripted answers against the real data', () => {
  const { zod } = buildExtractionSchema(taxonomy);
  const provider = createScriptedProvider();
  const ask = async (name: 'extraction' | 'clarification' | 'location', input: string): Promise<unknown> => {
    const result = await provider.complete({
      prompt: { name, version: 'test', system: '', user: '', input },
      schemaName: name,
      jsonSchema: {},
      timeoutMs: 1000,
    });
    if (!result.ok) throw new Error(`no scripted answer for ${input}`);
    return JSON.parse(result.text) as unknown;
  };

  it('validates the demo extraction, the clarification pair and the unsupported answer', async () => {
    const demo = 'I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000.';
    expect(zod.safeParse(await ask('extraction', demo)).success).toBe(true);
    expect(zod.safeParse(await ask('extraction', 'I need a gift')).success).toBe(true);
    expect(zod.safeParse(await ask('clarification', 'Gift | for my sister, under 2000 rupees')).success).toBe(true);
    expect(zod.safeParse(await ask('extraction', 'I want a unicorn saddle')).success).toBe(true);
  });

  it('keeps the ambiguous location candidates inside the real landmark set', async () => {
    const answer = (await ask('location', 'I am near the lift')) as { candidates: { id: string }[] };
    const ids = answer.candidates.map((c) => c.id);
    expect(ids.every((id) => landmarkIds.includes(id))).toBe(true);
    expect(buildLocationSchema(ids).zod.safeParse(answer).success).toBe(true);
  });
});
