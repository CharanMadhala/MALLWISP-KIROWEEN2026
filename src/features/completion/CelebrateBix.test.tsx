import { describe, expect, it } from 'vitest';
import { render } from '../../ui/render';
import { CelebrateBix, initialPhase } from './CelebrateBix';

const media = (reduce: boolean) => ({ matchMedia: () => ({ matches: reduce }) as MediaQueryList });

describe('CelebrateBix', () => {
  it('flies in first when motion is allowed', () => {
    expect(initialPhase(media(false))).toBe('fly');
  });

  it('starts at the still celebrating pose under reduced motion or without a window', () => {
    expect(initialPhase(media(true))).toBe('celebrate');
    expect(initialPhase(undefined)).toBe('celebrate');
  });

  it('renders the celebrating sprite in a static render', () => {
    const html = render(<CelebrateBix />);
    expect(html).toContain('data-phase="celebrate"');
    expect(html).toContain('bix-celebrating');
  });
});
