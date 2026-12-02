import { describe, expect, it } from 'vitest';

import { isDark, parseColor } from './surface';

describe('parseColor', () => {
  it('reads comma and space forms with and without alpha', () => {
    expect(parseColor('rgb(27, 21, 51)')).toEqual({ r: 27, g: 21, b: 51, a: 1 });
    expect(parseColor('rgba(255, 255, 255, 0.5)')).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
    expect(parseColor('rgb(0 0 0 / 50%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
    expect(parseColor('rgba(0, 0, 0, 0)')?.a).toBe(0);
  });
  it('rejects other values', () => {
    expect(parseColor('transparent')).toBeNull();
    expect(parseColor('#fff')).toBeNull();
  });
});

describe('isDark', () => {
  it('treats the night tokens as dark and paper, white and lilac as light', () => {
    expect(isDark({ r: 0x1b, g: 0x15, b: 0x33 })).toBe(true);
    expect(isDark({ r: 0x0b, g: 0x08, b: 0x16 })).toBe(true);
    expect(isDark({ r: 0x2b, g: 0x1f, b: 0x47 })).toBe(true);
    expect(isDark({ r: 255, g: 255, b: 255 })).toBe(false);
    expect(isDark({ r: 0xfa, g: 0xf7, b: 0xf2 })).toBe(false);
    expect(isDark({ r: 0xb7, g: 0xa4, b: 0xf5 })).toBe(false);
  });
});
