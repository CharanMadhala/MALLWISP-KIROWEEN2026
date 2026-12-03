// Keeps the generated manifest and the exported files in agreement (requirement 5).
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BRAND_FACE } from './brand-mark';
import { BIX_MANIFEST } from './manifest';

const dir = dirname(fileURLToPath(import.meta.url));
const webpFiles = readdirSync(dir).filter((f) => f.endsWith('.webp'));
const POSES = ['friendly-wave', 'flying-wave', 'thinking', 'flying', 'confused', 'celebrating', 'pointing', 'resting'];

describe('Bix manifest', () => {
  it('lists the eight approved poses once each', () => {
    expect(BIX_MANIFEST.map((e) => e.pose).sort()).toEqual([...POSES].sort());
  });

  it('has alt text, a meaning and at least one file for every pose', () => {
    for (const e of BIX_MANIFEST) {
      expect(e.alt.trim(), e.pose).not.toBe('');
      expect(e.meaning.trim(), e.pose).not.toBe('');
      expect(e.files.length, e.pose).toBeGreaterThan(0);
    }
  });

  it('matches the files on disk exactly, with correct sizes under 100 KB', () => {
    // The logo face (S11) is a brand asset listed in brand-mark.ts, not a pose.
    const listed = [...BIX_MANIFEST.flatMap((e) => e.files.map((f) => f.file)), ...BRAND_FACE.files.map((f) => f.file)];
    expect([...listed].sort()).toEqual([...webpFiles].sort());
    for (const e of BIX_MANIFEST) {
      for (const f of e.files) {
        expect(f.file, e.pose).toBe(`bix-${e.pose}-${f.width}.webp`);
        const bytes = statSync(join(dir, f.file)).size;
        expect(f.bytes, f.file).toBe(bytes);
        expect(bytes, f.file).toBeLessThanOrEqual(102_400);
      }
    }
  });
});
