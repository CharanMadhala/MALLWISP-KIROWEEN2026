// Dataset validator (roadmap I-03). Checks every file in data/mall/hollow-moon against its schema,
// ID scheme, geometry, graph and coverage rules, and that generated files and JSON schemas are
// current. Intentionally broken fixtures in data/fixtures/invalid are NOT loaded here.
// Valid fixtures in data/fixtures/valid are checked below. Run: npm run validate:data
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { SCHEMA_NAMES } from '../lib/json-schemas.ts';
import { REPO_ROOT, loadRawDataset, readJson } from '../lib/dataset-io.ts';
import { checkDataset, checkGraph } from './checks.ts';
import { parseTaxonomy } from '../../src/server/ai/taxonomy.ts';

let raw;
try {
  raw = loadRawDataset(SCHEMA_NAMES);
} catch (error) {
  console.error(`validate:data: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const { issues, summary } = checkDataset(raw, { fixtureExists: (path) => existsSync(join(REPO_ROOT, path)) });

// Valid fixtures must pass.
const validDir = 'data/fixtures/valid';
for (const name of ['routing-mini.graph.json']) {
  const graph = readJson(join(REPO_ROOT, validDir, name));
  for (const issue of checkGraph(graph)) issues.push({ ...issue, where: `${validDir}/${name}: ${issue.where}` });
}
for (const name of ['taxonomy-mini.json', 'taxonomy-alt.json']) {
  const result = parseTaxonomy(readJson(join(REPO_ROOT, validDir, name)));
  if (!result.ok) issues.push({ level: 'error', code: 'fixture', where: `${validDir}/${name}`, message: result.message });
}

const errors = issues.filter((i) => i.level === 'error');
const warnings = issues.filter((i) => i.level === 'warning');
const infos = issues.filter((i) => i.level === 'info');
for (const i of errors) console.error(`ERROR   [${i.code}] ${i.where}: ${i.message}`);
for (const i of warnings) console.warn(`WARNING [${i.code}] ${i.where}: ${i.message}`);
for (const i of infos) console.log(`NOTE    [${i.code}] ${i.where}: ${i.message}`);

console.log(
  `validate:data: ${summary.stores} stores, ${summary.kiosks} kiosks, ${summary.products} products in ${summary.categories} categories; ${summary.nodes} nodes, ${summary.edges} edges, ${summary.connectors} connectors, ${summary.places} places, ${summary.landmarks} landmarks (${summary.pillars} pillars).`,
);
if (errors.length > 0) {
  console.error(`validate:data: FAILED with ${errors.length} error(s).`);
  process.exit(1);
}
console.log(`validate:data: OK (${warnings.length} warning(s), ${infos.length} note(s)).`);
