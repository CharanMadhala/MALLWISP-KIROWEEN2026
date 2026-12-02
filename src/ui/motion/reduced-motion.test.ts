import { describe, expect, it } from 'vitest';
import { prefersReducedMotion } from './reduced-motion';

const fake = (matches: boolean) => ({ matchMedia: (query: string) => ({ matches: matches && query.includes('reduce') }) as MediaQueryList });

describe('prefersReducedMotion', () => {
  it('is true only when the reduce query matches', () => {
    expect(prefersReducedMotion(fake(true))).toBe(true);
    expect(prefersReducedMotion(fake(false))).toBe(false);
  });
  it('is false without matchMedia', () => {
    expect(prefersReducedMotion({} as Pick<Window, 'matchMedia'>)).toBe(false);
  });
});
