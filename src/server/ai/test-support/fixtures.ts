// Test-only helpers. Vite reads the JSON at build time, so no file-system module is needed.
import { parseTaxonomy } from '../taxonomy';
import type { Taxonomy } from '../taxonomy';

const files = import.meta.glob<unknown>('/data/fixtures/valid/taxonomy-*.json', {
  eager: true,
  import: 'default',
});

export function loadTaxonomyFixture(name: 'taxonomy-mini' | 'taxonomy-alt'): Taxonomy {
  const raw = files[`/data/fixtures/valid/${name}.json`];
  if (raw === undefined) throw new Error(`Missing fixture ${name}`);
  const parsed = parseTaxonomy(structuredClone(raw));
  if (!parsed.ok) throw new Error(`Fixture ${name} is not a valid taxonomy: ${parsed.message}`);
  return parsed.taxonomy;
}
