import { describe, expect, it } from 'vitest';

import categories from '../../../../data/mall/hollow-moon/categories.json';
import { buildExtractionSchema } from '../schemas';
import { loadTaxonomy } from '../taxonomy-source';
import { createFakeFetch, geminiBody, testPrompt } from '../test-support/fake-fetch';

import { createGeminiProvider, toGeminiSchema } from './gemini';

const SIZE_KEYWORDS = /"(\$schema|maxLength|minLength|maxItems|minItems)"/;

describe('toGeminiSchema (decision 0032)', () => {
  it('drops size keywords at every depth and keeps the rest', () => {
    const input = {
      $schema: 'x',
      type: 'object',
      additionalProperties: false,
      required: ['a'],
      properties: {
        a: { type: 'string', minLength: 1, maxLength: 9, enum: ['p', 'q'] },
        b: { type: 'array', maxItems: 3, minItems: 0, items: { type: 'string', maxLength: 5 } },
      },
    };
    expect(toGeminiSchema(input)).toEqual({
      type: 'object',
      additionalProperties: false,
      required: ['a'],
      properties: {
        a: { type: 'string', enum: ['p', 'q'] },
        b: { type: 'array', items: { type: 'string' } },
      },
    });
  });

  it('keeps every category and attribute enum of the real extraction schema', () => {
    const taxonomy = loadTaxonomy(categories);
    if (taxonomy === undefined) throw new Error('taxonomy failed to load');
    const full = JSON.stringify(buildExtractionSchema(taxonomy).json);
    const sent = JSON.stringify(toGeminiSchema(buildExtractionSchema(taxonomy).json));
    expect(sent).not.toMatch(SIZE_KEYWORDS);
    expect(sent.match(/"enum"/g)?.length).toBe(full.match(/"enum"/g)?.length);
    expect(sent.match(/"const"/g)?.length).toBe(full.match(/"const"/g)?.length);
    for (const c of taxonomy.categories) expect(sent).toContain(`"${c.id}"`);
  });

  it('is what the Gemini provider sends', async () => {
    const fake = createFakeFetch([new Response(JSON.stringify(geminiBody('{}')), { status: 200 })]);
    const provider = createGeminiProvider({ apiKey: 'k', model: 'm', fetchImpl: fake.fetchImpl });
    await provider.complete({
      prompt: testPrompt('extraction', 'x'),
      schemaName: 'extraction',
      jsonSchema: { type: 'object', properties: { a: { type: 'string', maxLength: 4 } } },
      timeoutMs: 8000,
    });
    const sentBody = fake.calls[0]?.init.body;
    if (typeof sentBody !== 'string') throw new Error('expected a JSON string body');
    const body = JSON.parse(sentBody) as { generationConfig: { responseJsonSchema: unknown } };
    expect(body.generationConfig.responseJsonSchema).toEqual({ type: 'object', properties: { a: { type: 'string' } } });
  });
});
