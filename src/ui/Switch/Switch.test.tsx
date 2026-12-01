import { describe, expect, it } from 'vitest';

import { Switch } from './Switch';
import { render } from '../render';

describe('Switch', () => {
  it('renders a labelled native checkbox with the switch role and a decorative track', () => {
    const html = render(<Switch label="Show other floors" defaultChecked />);
    expect(html).toMatch(/^<label class="switch"/);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('checked=""');
    expect(html).toContain('<span class="track" aria-hidden="true"><span class="thumb"></span></span>Show other floors');
  });

  it('supports disabled', () => {
    expect(render(<Switch label="x" disabled />)).toContain('disabled=""');
  });
});
