import { describe, expect, it } from 'vitest';
import { render } from '../render';
import { StoreSticker } from './StoreSticker';
import { ACTIVE_STICKER_STYLE, SMALL_STICKER_STYLE } from './sticker-style';

describe('StoreSticker', () => {
  it('uses the active style above 48px and the small style at 48px, decorative, with the name and a category icon', () => {
    const big = render(<StoreSticker storeId="ST-FF-001" name="Nike" group="footwear-sports" size="lg" />);
    expect(big).toContain(`data-sticker="${ACTIVE_STICKER_STYLE}"`);
    expect(big).toContain('aria-hidden="true"');
    expect(big).toContain('Nike');
    const small = render(<StoreSticker storeId="ST-FF-001" name="Nike" group="footwear-sports" size="sm" />);
    expect(small).toContain(`data-sticker="${SMALL_STICKER_STYLE}"`);
    expect(small).toContain('>Nike<');
    expect(small).toContain('<svg');
  });

  it('falls back safely for an unknown category', () => {
    expect(render(<StoreSticker storeId="X" name="Odd Shop" group={undefined} />)).toContain('Odd Shop');
  });
});
