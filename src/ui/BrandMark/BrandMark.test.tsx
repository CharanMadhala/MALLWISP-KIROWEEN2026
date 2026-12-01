import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { BrandMark } from './BrandMark';

describe('BrandMark', () => {
  it('renders the wordmark and a hidden placeholder tile', () => {
    const html = render(<BrandMark />);
    expect(html).toContain('<span class="word">MallWisp</span>');
    expect(html).toContain('<span class="mark" aria-hidden="true">');
    expect(html).toMatch(/Bix(<!-- -->)?<br\/>(<!-- -->)?mark/);
  });

  it('is not a link', () => {
    expect(render(<BrandMark />)).not.toContain('<a ');
  });

  it('applies the footer size class', () => {
    expect(render(<BrandMark size="footer" />)).toContain('brand footer');
    expect(render(<BrandMark />)).not.toContain('footer');
  });
});
