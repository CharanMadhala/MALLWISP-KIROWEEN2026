import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Footer } from './Footer';

describe('Footer', () => {
  it('renders a footer landmark with the brand and no link', () => {
    const html = render(<Footer />);
    // React 19 hoists an image preload <link> for the approved Bix face ahead of the element.
    expect(html).toMatch(/^(<link rel="preload"[^>]*\/>)?<footer class="ftr"/);
    expect(html).toContain('MallWisp');
    expect(html).not.toContain('<a ');
  });

  it('shows the three exact honesty labels', () => {
    const html = render(<Footer />);
    expect(html).toContain('>Prototype data, not affiliated with any real mall or brand</span>');
    expect(html).toContain('>Demo prices</span>');
    expect(html).toContain('>Schematic map, not an official floor plan</span>');
  });

  it('has a Hide Bix switch that is off by default', () => {
    const html = render(<Footer />);
    expect(html).toContain('role="switch"');
    expect(html).toContain('Hide Bix');
    expect(html).not.toContain('checked');
  });
});
