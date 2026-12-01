import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Tile } from './Tile';

describe('Tile', () => {
  it('renders the label, value and caption', () => {
    const html = render(<Tile label="Distance" value="420 m" caption="walking" />);
    expect(html).toContain('<span class="label">Distance</span>');
    expect(html).toContain('<span class="value">420 m</span>');
    expect(html).toContain('<span class="caption">walking</span>');
  });

  it('renders the icon chip only when an icon is given', () => {
    expect(render(<Tile label="x" value="1" />)).not.toContain('class="icon"');
    expect(render(<Tile label="x" value="1" icon={<i />} />)).toContain('class="icon"');
  });

  it('applies the variant and value size classes', () => {
    expect(render(<Tile label="x" value="1" variant="accent" />)).toContain('tile accent');
    expect(render(<Tile label="x" value="1" variant="inverse" />)).toContain('tile inverse');
    expect(render(<Tile label="x" value="1" valueSize="welcome" />)).toContain('value valueWelcome');
  });
});
