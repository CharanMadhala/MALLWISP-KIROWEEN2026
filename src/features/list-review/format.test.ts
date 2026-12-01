import { describe, expect, it } from 'vitest';
import { brandsLabel, categoryLabel, formatRupees } from './format';

describe('list formatting', () => {
  it('formats rupees with Indian grouping and no decimals', () => {
    expect(formatRupees(4000).replace(/\s/g, '')).toBe('₹4,000');
    expect(formatRupees(1250000).replace(/\s/g, '')).toBe('₹12,50,000');
  });

  it('turns category ids into readable lines', () => {
    expect(categoryLabel('footwear.running-shoes')).toBe('Footwear · Running shoes');
    expect(categoryLabel('gifts.birthday')).toBe('Gifts · Birthday');
    expect(categoryLabel('unknown')).toBe('Added by you');
    expect(categoryLabel('unsupported')).toBe('Not in the demo catalogue');
  });

  it('joins brands with "or"', () => {
    expect(brandsLabel([])).toBe('');
    expect(brandsLabel(['Nike'])).toBe('Nike');
    expect(brandsLabel(['Nike', 'Adidas'])).toBe('Nike or Adidas');
    expect(brandsLabel(['Nike', 'Adidas', 'Puma'])).toBe('Nike, Adidas or Puma');
  });
});
