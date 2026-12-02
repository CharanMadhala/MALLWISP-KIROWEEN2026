// Reports gzip sizes for the map budget (roadmap I-05): needs `npm run build` and `npm run build:gallery` first.
// Map chunk: the lazily loaded ThreeMapRenderer chunk and the chunks only it needs. Budget 600 KB gzip.
// Initial JS: the scripts index.html loads up front (dist). Budget 200 KB gzip, and no Three.js inside.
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

// Initial JS = the scripts and modulepreloads that dist/index.html loads up front. Lazy chunks (map, data) are not initial.
const html = readFileSync('dist/index.html', 'utf8');
const initialSrc = [...html.matchAll(/<(?:script[^>]*src|link[^>]*rel="modulepreload"[^>]*href)="\/?([^"]+\.js)"/g)].map((m) => m[1]);
const prodFiles = initialSrc.map((f) => join('dist', f));
const prodGz = prodFiles.reduce((sum, f) => sum + gz(f), 0);
const prodText = prodFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
const hasThree = /WebGLRenderer|@react-three|react-three-fiber/.test(prodText);

// Option B preview (F-01): the lazy Bix25D chunk of the bix-companion dev page. Informational, same 600 KB budget.
const bixKey = Object.keys(manifest).find((k) => k.includes('Bix25D'));
const bixEntry = Object.keys(manifest).find((k) => manifest[k].isEntry && manifest[k].src === 'bix-companion.html');
let bixLine = 'Bix 2.5D lazy chunk: not found in dist-gallery manifest (run npm run build:gallery)';
if (bixKey !== undefined && bixEntry !== undefined) {
  const bixInitial = closure(bixEntry);
  const bixOnly = [...closure(bixKey)].filter((k) => !bixInitial.has(k));
  const bixGz = bixOnly.reduce((sum, k) => sum + gz(join('dist-gallery', manifest[k].file)), 0);
  bixLine = `Bix 2.5D lazy chunk (preview, ${bixOnly.length} file(s)): ${(bixGz / KB).toFixed(1)} KB gzip (budget 600, informational)`;
}

// Motion scenes (F-01): lazy chunks of the production build. Informational; they must not be in the initial scripts.
const sceneLines = ['PlanningScene', 'FloorTransition', 'Celebration'].map((name) => {
  const file = readdirSync('dist/assets').find((f) => f.startsWith(`${name}-`) && f.endsWith('.js'));
  if (file === undefined) return `${name} lazy chunk: not found in dist/assets (run npm run build)`;
  const inInitial = initialSrc.some((src) => src.endsWith(file));
  return `${name} lazy chunk: ${(gz(join('dist/assets', file)) / KB).toFixed(1)} KB gzip${inInitial ? ' (IN INITIAL JS)' : ''}`;
});
const scenesInInitial = sceneLines.some((line) => line.includes('IN INITIAL JS'));

const map = (mapGz / KB).toFixed(1);
const init = (prodGz / KB).toFixed(1);
console.log(`Map chunk (lazy, ${lazyOnly.length} file(s)): ${map} KB gzip (budget 600)`);
console.log(bixLine);
for (const line of sceneLines) console.log(line);
console.log(`Production initial JS: ${init} KB gzip (budget 200); Three.js in production build: ${hasThree ? 'YES' : 'no'}`);
const ok = mapGz <= 600 * KB && prodGz <= 200 * KB && !hasThree && !scenesInInitial;
console.log(ok ? 'check-sizes: OK' : 'check-sizes: FAILED');
process.exit(ok ? 0 : 1);
