// Product photo picker (S11, roadmap I-19). Run: npm run photos:fetch [-- --swap ID ...] [-- --drop ID ...]
// [-- --approve-all] [-- --sheet] [-- --contact]. Dev only; reads the approved catalogue, never changes it.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPicks, approveAll, collectCandidates, fetchPhotos, pathsFor, readJson, renderCandidateSheets, renderContactPngs, renderSheet, swapOrDrop } from './run.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const paths = pathsFor(root);
const args = process.argv.slice(2);
const catalogue = JSON.parse(readFileSync(join(root, 'data', 'mall', 'hollow-moon', 'products.json'), 'utf8'));
const products = catalogue.products.map((p) => ({ id: p.id, name: p.name, brand: p.brand ?? '', category: p.category, subcategory: p.subcategory, attributes: p.attributes ?? {} }));
// Every catalogue brand plus common sportswear and fashion brands: their names in a title or tag hint at a logo.
const brandWords = [...new Set([...products.map((p) => p.brand), 'nike', 'adidas', 'puma', 'reebok', 'asics', 'skechers', 'new balance', 'converse', 'vans', 'fila', 'gucci', 'zara', 'apple', 'samsung', 'sony', 'jbl', 'bose', 'lego', 'starbucks'])].filter((b) => b !== '');
const log = (line) => console.log(line);
const ids = (flag) => {
  const at = args.indexOf(flag);
  if (at < 0) return [];
  const out = [];
  for (const value of args.slice(at + 1)) {
    if (value.startsWith('--')) break;
    out.push(value);
  }
  return out;
};

function writeSheet() {
  const manifest = readJson(paths.manifest, {});
  const decisions = readJson(paths.decisions, { excluded: {}, dropped: [] });
  writeFileSync(paths.sheet, renderSheet(products, manifest, decisions.dropped));
  const count = Object.keys(manifest).length;
  console.log(`photos: ${String(count)} of ${String(products.length)} products have a photo; review sheet at design/previews/product-photos.html`);
}

try {
  const options = { products, brandWords, paths, log };
  if (args.includes('--approve-all')) {
    console.log(`photos: approved ${String(approveAll(paths))} photos`);
  } else if (args.includes('--swap')) {
    await swapOrDrop('swap', ids('--swap'), options);
  } else if (args.includes('--drop')) {
    await swapOrDrop('drop', ids('--drop'), options);
  } else if (args.includes('--candidates')) {
    const candidates = await collectCandidates(options);
    for (const f of await renderCandidateSheets(products, candidates, paths)) console.log(f);
  } else if (args.includes('--apply-picks')) {
    await applyPicks(options);
  } else if (args.includes('--contact')) {
    const files = await renderContactPngs(products, readJson(paths.manifest, {}), paths, join(paths.cacheDir, 'contact'));
    for (const f of files) console.log(f);
  } else if (!args.includes('--sheet')) {
    await fetchPhotos(options);
  }
  writeSheet();
} catch (error) {
  console.error(`photos: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
