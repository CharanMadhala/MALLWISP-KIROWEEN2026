// JSON schema text generated from the Zod schemas in data/schemas/index.ts.
import { z } from 'zod';

import { SCHEMA_REGISTRY } from '../../data/schemas/index.ts';
import { formatJson } from './json-format.ts';

/** File name (without `.schema.json`) to the exact text that must be on disk. */
export function jsonSchemaTexts(): Record<string, string> {
  const texts: Record<string, string> = {};
  for (const [name, schema] of Object.entries(SCHEMA_REGISTRY)) {
    texts[name] = formatJson(z.toJSONSchema(schema as z.ZodType, { target: 'draft-2020-12', unrepresentable: 'any' }));
  }
  return texts;
}

export const SCHEMA_NAMES: readonly string[] = Object.keys(SCHEMA_REGISTRY);
