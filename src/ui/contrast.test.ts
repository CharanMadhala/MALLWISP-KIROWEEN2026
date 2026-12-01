import { describe, expect, it } from 'vitest';

import { contrastRatio } from './contrast';

interface Pair {
  name: string;
  fg: string;
  bg: string;
  min: number;
}

// Literal approved hex values (design/previews/palette.html pairs and decision 0008).
const pairs: Pair[] = [
  { name: 'night-text on night', fg: '#F4F0FF', bg: '#1B1533', min: 4.5 },
  { name: 'night-text-muted on night', fg: '#C9BEEA', bg: '#1B1533', min: 4.5 },
  { name: 'ink on primary', fg: '#111111', bg: '#B7A4F5', min: 4.5 },
  { name: 'primary on night', fg: '#B7A4F5', bg: '#1B1533', min: 3 },
  { name: 'bix-violet on canvas', fg: '#5F4679', bg: '#FFFFFF', min: 3 },
  { name: 'night-line on night', fg: '#8C7AAA', bg: '#1B1533', min: 3 },
  { name: 'error on canvas', fg: '#C0392B', bg: '#FFFFFF', min: 4.5 },
  { name: 'ink on accent', fg: '#111111', bg: '#FF9F4A', min: 4.5 },
];

describe('contrast pairs', () => {
  it.each(pairs)('$name meets $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min);
  });

  it('computes known extremes', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('matches the night Header values of decision 0008 to one decimal', () => {
    const one = (fg: string, bg: string) => Math.round(contrastRatio(fg, bg) * 10) / 10;
    expect(one('#F4F0FF', '#1B1533')).toBe(15.6);
    expect(one('#C9BEEA', '#1B1533')).toBe(10.0);
    expect(one('#111111', '#B7A4F5')).toBe(8.7);
    expect(one('#B7A4F5', '#1B1533')).toBe(8.0);
  });
});
