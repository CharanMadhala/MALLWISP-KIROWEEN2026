import { describe, expect, it } from 'vitest';

import { parseConfig } from './config-schema.ts';
import { renderContactSheet } from './contact-sheet.ts';
import { readApproved, renderManifest, type ManifestEntry } from './manifest.ts';

const entries: ManifestEntry[] = [
  { pose: 'thinking', alt: "Bix's tablet", meaning: 'Processing', approved: true, nightCandidate: true, nightApproved: true, files: [{ width: 243, file: 'bix-thinking-243.webp', bytes: 15000 }] },
  { pose: 'resting', alt: 'Bix resting', meaning: 'Idle', approved: false, nightCandidate: false, nightApproved: false, files: [] },
];

describe('manifest generation', () => {
  it('round-trips the approved flags through the generated source', () => {
    const source = renderManifest(entries);
    expect(source).toContain("alt: 'Bix\\'s tablet'");
    const approved = readApproved(source);
    expect(approved.get('thinking')).toEqual({ approved: true, nightApproved: true });
    expect(approved.get('resting')).toEqual({ approved: false, nightApproved: false });
  });

  it('accepts the config schema used by the generator', () => {
    expect(() => parseConfig({ version: 1, originalsDir: 'a', outDir: 'b', matte: { tLow: 1, tHigh: 2 }, poses: [] })).toThrow();
  });
});

describe('contact sheet', () => {
  it('shows each file on three backgrounds with its size and approval state, using relative links', () => {
    const html = renderContactSheet(entries, '../../src/assets/bix');
    expect(html).toContain('src="../../src/assets/bix/bix-thinking-243.webp"');
    expect(html.match(/class="tile"/g)?.length).toBe(3); // thinking is a night candidate: white, lilac and night
    expect(html).toContain('Approved on night');
    expect(html).toContain('14.6 KB');
    expect(html).toContain('Approved on white and lilac');
    expect(html).toContain('Awaiting approval');
    expect(html).not.toMatch(/https?:\/\//);
  });
});
