import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { BrandMark } from './BrandMark';

describe('BrandMark', () => {
  it('renders the wordmark and the hidden tile with the approved Bix face (owner approved, S11)', () => {
    const html = render(<BrandMark />);
    expect(html).toContain('<span class="word">MallWisp</span>');
    expect(html).toContain('<span class="mark" aria-hidden="true">');
    expect(html).toMatch(/<img src="[^"]*bix-face-64[^"]*" alt=""/);
  });

  it('shows the labelled placeholder while the face is not approved', () => {
    const html = render(<BrandMark face={{ approved: false, files: [] }} />);
    expect(html).toMatch(/Bix(<!-- -->)?<br\/>(<!-- -->)?mark/);
  });

  it('shows the Bix face once approved, with empty alt inside the hidden tile (S11)', () => {
    const html = render(<BrandMark face={{ approved: true, files: [{ width: 64, file: 'bix-face-64.webp' }, { width: 128, file: 'bix-face-128.webp' }] }} />);
    expect(html).toMatch(/<img src="[^"]*bix-face-64[^"]*" alt=""/);
    expect(html).not.toContain('mark</span>');
  });

  it('keeps the placeholder while the face is not approved', () => {
    const html = render(<BrandMark face={{ approved: false, files: [{ width: 64, file: 'bix-face-64.webp' }] }} />);
    expect(html).not.toContain('<img');
  });

  it('is not a link', () => {
    expect(render(<BrandMark />)).not.toContain('<a ');
  });

  it('applies the footer size class', () => {
    expect(render(<BrandMark size="footer" />)).toContain('brand footer');
    expect(render(<BrandMark />)).not.toContain('footer');
  });
});
