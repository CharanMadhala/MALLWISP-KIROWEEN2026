import { describe, expect, it } from 'vitest';

import { isPauseSkipped, navigateWithoutPause } from './navigation-state';

describe('navigateWithoutPause', () => {
  it('skips the pause prompt only while the navigation runs', () => {
    let during: boolean | undefined;
    expect(isPauseSkipped()).toBe(false);
    navigateWithoutPause(() => {
      during = isPauseSkipped();
    });
    expect(during).toBe(true);
    expect(isPauseSkipped()).toBe(false);
  });

  it('clears the flag when the navigation throws', () => {
    expect(() => {
      navigateWithoutPause(() => {
        throw new Error('boom');
      });
    }).toThrow('boom');
    expect(isPauseSkipped()).toBe(false);
  });
});
