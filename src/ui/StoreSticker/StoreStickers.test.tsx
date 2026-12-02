import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import stores from '../../../data/mall/hollow-moon/stores.json';
import { ACTIVE_STICKER_STYLE } from './sticker-style';
import { StyledSticker } from './StyledSticker';
import { CATEGORY_GROUPS } from './sticker-model';
import type { StickerSize, StickerStyle } from './sticker-model';

const all = stores.stores as { id: string; name: string; categoryGroup: string }[];
const STYLES: StickerStyle[] = ['flat', 'iso', 'badge', 'detailed'];
const SIZES: StickerSize[] = ['lg', 'md', 'sm'];
/** Visible text: line breaks between sign lines count as a space. */
const text = (html: string): string => html.replace(/<\/tspan><tspan[^>]*>/g, ' ').replace(/<[^>]+>/g, '|');
const oneEach = Object.keys(CATEGORY_GROUPS).map((g) => {
  const found = all.find((s) => s.categoryGroup === g);
  if (found === undefined) throw new Error(`No store in group ${g}`);
  return found;
});

describe('storefront stickers render', () => {
  for (const style of STYLES) {
    for (const size of SIZES) {
      it(`${style} at ${size}: every category renders, is decorative and carries the store name as text`, () => {
        for (const s of oneEach) {
          const html = renderToStaticMarkup(<StyledSticker style={style} size={size} storeId={s.id} name={s.name} group={s.categoryGroup} />);
          expect(html).toContain('aria-hidden="true"');
          expect(text(html)).toContain(s.name.replace(/&/g, '&amp;'));
          // The category is shown by a Lucide icon (an svg with lucide classes), never by colour alone.
          expect(html).toContain('lucide');
        }
      });
    }
  }
  it('the name sits in a label chip below the large size for the isometric styles, and on the sign for flat', () => {
    const s = oneEach[0];
    if (s === undefined) throw new Error('no stores');
    const p = { storeId: s.id, name: s.name, group: s.categoryGroup };
    expect(renderToStaticMarkup(<StyledSticker style="detailed" size="md" {...p} />)).toContain('data-sticker-name');
    expect(renderToStaticMarkup(<StyledSticker style="detailed" size="lg" {...p} />)).not.toContain('data-sticker-name');
    expect(renderToStaticMarkup(<StyledSticker style="flat" size="md" {...p} />)).not.toContain('data-sticker-name');
    expect(renderToStaticMarkup(<StyledSticker style="flat" size="sm" {...p} />)).toContain('data-sticker-name');
  });
  it('two stores in one category render differently', () => {
    const food = all.filter((s) => s.categoryGroup === 'food-beverage').slice(0, 6);
    const html = new Set(food.map((s) => renderToStaticMarkup(<StyledSticker style="detailed" size="md" storeId={s.id} name="Same" group={s.categoryGroup} />).replace(/id="[^"]*"|url\(#[^)]*\)/g, '')));
    expect(html.size).toBeGreaterThanOrEqual(5);
  });
  it('the active style is one of the known styles', () => {
    expect(STYLES).toContain(ACTIVE_STICKER_STYLE);
  });
});
