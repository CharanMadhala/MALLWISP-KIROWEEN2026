/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../../', import.meta.url));
const MAP = join(SRC, 'features', 'navigation', 'map') + sep;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const BIX_DEV = join(SRC, 'features', 'bix', 'dev') + sep;

const imports = (file: string): string[] =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '');

const all = files(SRC).filter((f) => !f.endsWith('boundaries.test.ts'));

describe('map module boundaries', () => {
  it('only src/features/navigation/map (and the Bix option B dev preview) imports three or @react-three', () => {
    const offenders = all.filter((f) => !f.startsWith(MAP) && !f.startsWith(BIX_DEV) && imports(f).some((i) => i === 'three' || i.startsWith('three/') || i.startsWith('@react-three/')));
    expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
  });

  it('nothing outside the Bix dev page imports the option B preview', () => {
    const offenders = all.filter((f) => !f.startsWith(BIX_DEV) && imports(f).some((i) => /bix\/dev(\/|$)/.test(i)));
    expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
  });

  it('only the three/ folder imports three or @react-three', () => {
    const offenders = all.filter((f) => f.startsWith(MAP) && !f.startsWith(`${MAP}three${sep}`) && imports(f).some((i) => i === 'three' || i.startsWith('@react-three/')));
    expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
  });

  it('the pure modules do not import react or three', () => {
    for (const name of ['geometry', 'floor-visibility', 'route-lines', 'labels', 'capability', 'map-data', 'map-colours']) {
      const bad = imports(join(MAP, `${name}.ts`)).filter((i) => i === 'react' || i.startsWith('three') || i.startsWith('@react-three'));
      expect(bad, name).toEqual([]);
    }
  });

  it('nothing in src imports design/ or raw_references/', () => {
    const offenders = all.filter((f) => imports(f).some((i) => /(^|\/)(design|raw_references)\//.test(i)));
    expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
  });

  it('only the dev entry and the lazy loader (S6 screens) read the real mall data files', () => {
    const readers = all.filter((f) => readFileSync(f, 'utf8').includes('import.meta.glob') && f.startsWith(MAP) && !f.endsWith('.test.ts'));
    expect(readers.map((f) => relative(MAP, f).split(sep).join('/')).sort()).toEqual(['dev/demo-route.ts', 'load-lazy-map-data.ts', 'load-real-map-data.ts']);
  });
});
