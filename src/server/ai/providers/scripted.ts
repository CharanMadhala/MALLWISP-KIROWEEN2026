import { z } from 'zod';

import { normaliseForLookup } from '../sanitise';
import type { AiProvider, ProviderRequest, ProviderResult } from '../types';

import clarification from '../scripted/clarification.json';
import extractionDemo from '../scripted/extraction-demo.json';
import extractionUnsupported from '../scripted/extraction-unsupported.json';
import locationAmbiguous from '../scripted/location-ambiguous.json';

const fileSchema = z.object({
  version: z.number(),
  entries: z.array(z.object({ prompt: z.string(), input: z.string(), answer: z.unknown() })),
});

export const SCRIPTED_MODEL = 'scripted-v1';

function buildIndex(files: readonly unknown[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const file of files) {
    for (const entry of fileSchema.parse(file).entries) {
      index.set(`${entry.prompt}|${normaliseForLookup(entry.input)}`, JSON.stringify(entry.answer));
    }
  }
  return index;
}

const INDEX = buildIndex([extractionDemo, clarification, extractionUnsupported, locationAmbiguous]);

/**
 * Answers recorded inputs only: no network, no randomness. Any other input is `unavailable`
 * so the caller uses the manual path.
 */
export function createScriptedProvider(): AiProvider {
  return {
    name: 'scripted',
    model: SCRIPTED_MODEL,
    complete(request: ProviderRequest): Promise<ProviderResult> {
      const key = `${request.prompt.name}|${normaliseForLookup(request.prompt.input)}`;
      const text = INDEX.get(key);
      if (text === undefined) {
        return Promise.resolve({
          ok: false,
          error: { code: 'unavailable', message: 'No recorded demo answer for this request' },
        });
      }
      return Promise.resolve({ ok: true, text });
    },
  };
}
