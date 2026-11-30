import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Loader } from './Loader';

describe('Loader', () => {
  it('renders three dots in a status region with the default label', () => {
    const html = render(<Loader />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Loading"');
    expect(html.match(/class="dot"/g)).toHaveLength(3);
  });

  it('accepts a custom label and sets no inline animation', () => {
    const html = render(<Loader label="Finding stores" />);
    expect(html).toContain('aria-label="Finding stores"');
    expect(html).not.toContain('style=');
  });
});
