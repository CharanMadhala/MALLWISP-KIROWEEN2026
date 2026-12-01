import { describe, expect, it } from 'vitest';
import { render } from '../render';
import { StoreSticker } from './StoreSticker';

describe('StoreSticker', () => {
  it('shows the name on the sign, is decorative and takes the category colour', () => {
    const html = render(<StoreSticker name="Nike" colour="#7FB3E6" size="sm" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('>Nike<');
    expect(html).toContain('--cat:#7FB3E6');
    expect(html).toContain('sticker sm');
  });
});
