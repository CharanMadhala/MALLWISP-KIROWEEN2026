import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders a span with the default class', () => {
    expect(render(<Badge>Demo price</Badge>)).toBe('<span class="badge">Demo price</span>');
  });

  it.each([
    ['accent', 'badge accent'],
    ['dot', 'badge dot'],
    ['warning', 'badge warning'],
    ['ok', 'badge ok'],
  ] as const)('applies the %s variant', (variant, classes) => {
    expect(render(<Badge variant={variant}>x</Badge>)).toContain(`class="${classes}"`);
  });
});
