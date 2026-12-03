import { describe, expect, it } from 'vitest';
import { REVEAL_THRESHOLD, revealSupported, shouldReveal } from './reveal-on-scroll';

const media = (reduce: boolean) => () => ({ matches: reduce }) as MediaQueryList;

describe('route reveal on scroll', () => {
  it('shows an item when at least half of it is on screen, hides it below that', () => {
    expect(REVEAL_THRESHOLD).toBe(0.5);
    expect(shouldReveal(0.5, 100, 50, 800)).toBe(true);
    expect(shouldReveal(0.49, 100, 49, 800)).toBe(false);
    expect(shouldReveal(0, 100, 0, 800)).toBe(false);
  });

  it('a very tall item shows once it covers half of the viewport', () => {
    expect(shouldReveal(0.25, 2000, 400, 800)).toBe(true);
    expect(shouldReveal(0.1, 2000, 200, 800)).toBe(false);
  });

  it('does nothing under reduced motion or without IntersectionObserver', () => {
    const observer = function IntersectionObserver() {};
    expect(revealSupported({ matchMedia: media(false), IntersectionObserver: observer })).toBe(true);
    expect(revealSupported({ matchMedia: media(true), IntersectionObserver: observer })).toBe(false);
    expect(revealSupported({ matchMedia: media(false) })).toBe(false);
  });
});
