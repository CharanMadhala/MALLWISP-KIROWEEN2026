// Reports gzip sizes for the map budget (roadmap I-05): needs `npm run build` and `npm run build:gallery` first.
// Map chunk: the lazily loaded ThreeMapRenderer chunk and the chunks only it needs. Budget 600 KB gzip.
// Initial JS: every JS file of the production build (dist). Budget 200 KB gzip, and no Three.js inside.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1024;
const gz = (file) => gzipSync(readFileSync(file)).length;

const manifest = JSON.parse(readFileSync('dist-gallery/.vite/manifest.json', 'utf8'));
const closure = (key, seen = new Set()) => {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const dep of manifest[key]?.imports ?? []) closure(dep, seen);
  return seen;
};
const lazyKey = Object.keys(manifest).find((k) => k.includes('ThreeMapRenderer'));
if (lazyKey === undefined) throw new Error('ThreeMapRenderer chunk not found in dist-gallery manifest.');
const mapEntry = Object.keys(manifest).find((k) => manifest[k].isEntry && manifest[k].src === 'map.html');
const initial = closure(mapEntry);
const lazyOnly = [...closure(lazyKey)].filter((k) => !initial.has(k));
const mapGz = lazyOnly.reduce((sum, k) => sum + gz(join('dist-gallery', manifest[k].file)), 0);

const prodFiles = readdirSync('dist/assets').filter((f) => f.endsWith('.js')).map((f) => join('dist/assets', f));
const prodGz = prodFiles.reduce((sum, f) => sum + gz(f), 0);
const prodText = prodFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
const hasThree = /WebGLRenderer|@react-three|react-three-fiber/.test(prodText);

const map = (mapGz / KB).toFixed(1);
const init = (prodGz / KB).toFixed(1);
console.log(`Map chunk (lazy, ${lazyOnly.length} file(s)): ${map} KB gzip (budget 600)`);
console.log(`Production initial JS: ${init} KB gzip (budget 200); Three.js in production build: ${hasThree ? 'YES' : 'no'}`);
const ok = mapGz <= 600 * KB && prodGz <= 200 * KB && !hasThree;
console.log(ok ? 'check-sizes: OK' : 'check-sizes: FAILED');
process.exit(ok ? 0 : 1);
