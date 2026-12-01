// Writes data/schemas/*.schema.json from the Zod schemas. Run: npm run generate:schemas
import { join } from 'node:path';

import { SCHEMA_DIR, writeText } from '../lib/dataset-io.ts';
import { jsonSchemaTexts } from '../lib/json-schemas.ts';

const texts = jsonSchemaTexts();
for (const [name, text] of Object.entries(texts)) writeText(join(SCHEMA_DIR, `${name}.schema.json`), text);
console.log(`generate:schemas: wrote ${Object.keys(texts).length} JSON schema files to data/schemas/.`);
