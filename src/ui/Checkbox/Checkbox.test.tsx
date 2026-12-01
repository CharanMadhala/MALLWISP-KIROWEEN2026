import { describe, expect, it } from 'vitest';

import { Checkbox } from './Checkbox';
import { render } from '../render';

describe('Checkbox', () => {
  it('renders a label around a native checkbox and a decorative box', () => {
    const html = render(<Checkbox label="Bought" defaultChecked />);
    expect(html).toMatch(/^<label class="check"/);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked=""');
    expect(html).toContain('<span class="box" aria-hidden="true"></span>Bought');
  });

  it('supports disabled', () => {
    expect(render(<Checkbox label="x" disabled />)).toContain('disabled=""');
  });
});
