import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  it('renders a trigger button described by a tooltip bubble', () => {
    const html = render(<Tooltip label="Why this match?">Matches: Nike</Tooltip>);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*aria-describedby="([^"]+)"/);
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? 'missing';
    expect(html).toContain(`role="tooltip" id="${id}"`);
    expect(html).toContain('Why this match?');
    expect(html).toContain('Matches: Nike');
  });

  it('starts closed (no open class) and shows a decorative info icon', () => {
    const html = render(<Tooltip label="Why?">x</Tooltip>);
    expect(html).not.toContain('bubble open');
    expect(html).toContain('<svg');
    expect(html).toContain('aria-hidden="true"');
  });
});
