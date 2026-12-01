// Generates graph.json and landmarks.json from the authored layouts (mall-data.md section 6B).
// Generated files are committed and never edited by hand. Run: npm run generate:graph
import { join } from 'node:path';

import { floorsSchema, layoutSchema, storesSchema } from '../../data/schemas/index.ts';
import { MALL_DIR, FLOOR_FILES, readJson, writeText } from '../lib/dataset-io.ts';
import { formatJson } from '../lib/json-format.ts';
import { generateGraph } from './generate.ts';

function parse(schema, name, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    console.error(`generate:graph: ${name} does not match its schema: ${result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    process.exit(1);
  }
  return result.data;
}

const floors = parse(floorsSchema, 'floors.json', readJson(join(MALL_DIR, 'floors.json')));
const stores = parse(storesSchema, 'stores.json', readJson(join(MALL_DIR, 'stores.json')));
const layouts = FLOOR_FILES.map((f) => parse(layoutSchema, `layout/${f}.json`, readJson(join(MALL_DIR, 'layout', `${f}.json`))));

let output;
try {
  output = generateGraph({ floors, layouts, stores });
} catch (error) {
  console.error(`generate:graph: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

writeText(join(MALL_DIR, 'graph.json'), formatJson(output.graph));
writeText(join(MALL_DIR, 'landmarks.json'), formatJson(output.landmarks));
console.log(
  `generate:graph: wrote graph.json (${output.graph.nodes.length} nodes, ${output.graph.edges.length} edges, ${output.graph.connectors.length} connectors, ${output.graph.places.length} places) and landmarks.json (${output.landmarks.landmarks.length} landmarks).`,
);
