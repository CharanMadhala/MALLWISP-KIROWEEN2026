import { describe, expect, it } from 'vitest';

import type { BixPoseEntry } from '../../assets/bix/manifest';
import { render } from '../render';
import { BixSprite, BixSpriteView } from './BixSprite';
import { resolveBixSpriteAsset } from './bix-sprite-asset';

const entry = (approved: boolean, nightApproved = false): BixPoseEntry => ({
  pose: 'thinking',
  alt: 'Bix thinking while holding a tablet',
  meaning: 'Processing',
  approved,
  nightCandidate: true,
  nightApproved,
  files: [
    { width: 243, file: 'bix-thinking-243.webp', bytes: 1000 },
    { width: 512, file: 'bix-thinking-512.webp', bytes: 2000 },
  ],
});
const urls = { 'bix-thinking-243.webp': '/small.webp', 'bix-thinking-512.webp': '/big.webp' };

describe('BixSprite', () => {
  it('renders the sprite with alt text and the sticker class when the pose is approved', () => {
    const html = render(<BixSpriteView pose="thinking" size={96} manifest={[entry(true)]} urls={urls} />);
    expect(html).toContain('<img');
    expect(html).toContain('alt="Bix thinking while holding a tablet"');
    expect(html).toContain('src="/small.webp"');
    expect(html).toContain('sprite sticker');
    expect(html).toContain('loading="lazy"');
  });

  it('picks a larger file for a larger display size and none of the sticker styling when turned off', () => {
    const html = render(<BixSpriteView pose="thinking" size={400} sticker={false} manifest={[entry(true)]} urls={urls} />);
    expect(html).toContain('src="/big.webp"');
    expect(html).not.toContain('sticker');
  });

  it('renders a labelled placeholder when the pose is not approved', () => {
    const html = render(<BixSpriteView pose="thinking" size={96} manifest={[entry(false)]} urls={urls} />);
    expect(html).not.toContain('<img');
    expect(html).toContain('class="placeholder"');
    expect(html).toContain('aria-label="Bix placeholder, thinking pose"');
    expect(html).toContain('height:96px');
  });

  it('renders a placeholder when the manifest has no file for the pose', () => {
    const html = render(<BixSpriteView pose="resting" size={64} manifest={[entry(true)]} urls={urls} />);
    expect(html).toContain('class="placeholder"');
  });

  it('hides decorative sprites and placeholders from assistive technology', () => {
    const sprite = render(<BixSpriteView pose="thinking" size={96} decorative manifest={[entry(true)]} urls={urls} />);
    expect(sprite).toContain('alt=""');
    expect(sprite).toContain('aria-hidden="true"');
    const placeholder = render(<BixSpriteView pose="thinking" size={96} decorative manifest={[entry(false)]} urls={urls} />);
    expect(placeholder).toContain('aria-hidden="true"');
    expect(placeholder).not.toContain('role="img"');
  });

  it('keeps approved poses off the night surface unless they were approved there', () => {
    const light = render(<BixSpriteView pose="thinking" size={96} surface="night" manifest={[entry(true)]} urls={urls} />);
    expect(light).toContain('class="placeholder"');
    const night = render(<BixSpriteView pose="thinking" size={96} surface="night" manifest={[entry(true, true)]} urls={urls} />);
    expect(night).toContain('<img');
  });

  it('uses the real manifest by default and never crashes on any pose', () => {
    expect(render(<BixSprite pose="friendly-wave" size={96} />).length).toBeGreaterThan(0);
  });
});

describe('resolveBixSpriteAsset', () => {
  const night = (nightApproved: boolean): BixPoseEntry => ({ ...entry(true, nightApproved), pose: 'thinking' });
  it('returns the url and alt on a surface where the pose is approved', () => {
    expect(resolveBixSpriteAsset('thinking', 'night', 96, [night(true)], urls)).toEqual({ url: '/small.webp', alt: 'Bix thinking while holding a tablet' });
  });
  it('returns nothing on night when the pose is not night approved, and for unknown poses', () => {
    expect(resolveBixSpriteAsset('thinking', 'night', 96, [night(false)], urls)).toBeUndefined();
    expect(resolveBixSpriteAsset('resting', 'light', 96, [night(true)], urls)).toBeUndefined();
  });
  it('uses the friendly wave on night in the real manifest', () => {
    expect(resolveBixSpriteAsset('friendly-wave', 'night', 48)?.alt).toMatch(/waving/);
  });
});

describe('BixSprite hidden by the shopper', () => {
  it('marks in-screen sprites for the companion yield rule, and renders nothing when Bix is hidden', async () => {
    const { bixPreferenceStore } = await import('./bix-preference');
    bixPreferenceStore.getState().setHidden(false);
    expect(render(<BixSprite pose="friendly-wave" size={96} />)).toContain('data-bix-sprite');
    expect(render(<BixSpriteView pose="thinking" size={96} manifest={[entry(true)]} urls={urls} />)).not.toContain('data-bix-sprite');
    bixPreferenceStore.getState().setHidden(true);
    expect(render(<BixSprite pose="friendly-wave" size={96} />)).toBe('');
    bixPreferenceStore.getState().setHidden(false);
  });
});
