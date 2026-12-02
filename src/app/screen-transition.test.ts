import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SCREEN_CHANGE_MAX_MS, SCREEN_CHANGE_MIN_MS, SCREEN_CHANGE_MS, SCREEN_SLIDE_PX } from './screen-transition';

const tokens = readFileSync('src/ui/tokens.css', 'utf8');
const css = readFileSync('src/app/ScreenTransition.module.css', 'utf8');

describe('screen change motion', () => {
  it('lasts 150 to 200 ms', () => {
    expect(SCREEN_CHANGE_MS).toBeGreaterThanOrEqual(SCREEN_CHANGE_MIN_MS);
    expect(SCREEN_CHANGE_MS).toBeLessThanOrEqual(SCREEN_CHANGE_MAX_MS);
  });
  it('keeps the token in step with the constant and leaves the press timings alone', () => {
    expect(tokens).toContain(`--motion-screen: ${String(SCREEN_CHANGE_MS)}ms;`);
    expect(tokens).toContain(`--motion-screen-slide: ${String(SCREEN_SLIDE_PX)}px;`);
    expect(tokens).toContain('--dur-press: 120ms;');
    expect(tokens).toContain('--dur-base: 180ms;');
  });
  it('animates only without a reduced-motion preference and never locks pointer events', () => {
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(css).not.toContain('pointer-events');
  });
});
