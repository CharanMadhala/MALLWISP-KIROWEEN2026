// Bix cutout pipeline (roadmap I-14). Run: npm run bix:cutout [-- --pose <name>] [-- --measure]
// Dev-only. Reads raw_references/image_references/bix (never modified) and writes src/assets/bix/*.webp.
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cutoutConfig } from './config.ts';
import { renderContactSheet } from './contact-sheet.ts';
import { collectBrand, collectEntries, readExistingApproved, renderBrandMark, renderManifest } from './manifest.ts';
import { measureSources, runCutout } from './run.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const poseIndex = args.indexOf('--pose');
const only = poseIndex >= 0 ? args[poseIndex + 1] : undefined;

try {
  if (args.includes('--measure')) {
    const report = await measureSources(cutoutConfig, root);
    for (const [file, { size, boxes }] of Object.entries(report)) {
      console.log(`${file} (${size})`);
      for (const b of boxes) console.log(`  x=${b.x} y=${b.y} w=${b.w} h=${b.h} pixels=${b.pixels}`);
    }
  } else {
    console.log(`bix:cutout: processing ${only ?? 'all poses'}`);
    const results = await runCutout(cutoutConfig, { root, only, log: (line) => console.log(line) });
    const outDir = join(root, cutoutConfig.outDir);
    const manifestPath = join(outDir, 'manifest.ts');
    const entries = collectEntries(cutoutConfig, outDir, readExistingApproved(manifestPath));
    writeFileSync(manifestPath, renderManifest(entries));
    const brandPath = join(outDir, 'brand-mark.ts');
    const brand = collectBrand(cutoutConfig, outDir, readExistingApproved(brandPath));
    writeFileSync(brandPath, renderBrandMark(brand[0]));
    const sheetPath = join(root, 'design', 'previews', 'bix-cutouts.html');
    writeFileSync(sheetPath, renderContactSheet([...entries, ...brand], '../../src/assets/bix'));
    console.log(`bix:cutout: done (${results.length} pose${results.length === 1 ? '' : 's'}). Sources unchanged.`);
    console.log('bix:cutout: wrote src/assets/bix/manifest.ts and design/previews/bix-cutouts.html');
  }
} catch (error) {
  console.error(`bix:cutout: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
