import { describe, expect, it } from 'vitest';

import { Chip } from './Chip';
import { render } from '../render';

describe('Chip', () => {
  it('exposes the pressed state through aria-pressed and shows a check icon', () => {
    const html = render(<Chip pressed>Lifts</Chip>);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('<svg');
    expect(html).toContain('Lifts');
  });

  it('shows no check icon when not pressed', () => {
    const html = render(<Chip pressed={false}>Lifts</Chip>);
    expect(html).toContain('aria-pressed="false"');
    expect(html).not.toContain('<svg');
  });

  it('is a native button of type button and supports disabled', () => {
    const html = render(
      <Chip pressed={false} disabled>
        x
      </Chip>,
    );
    expect(html).toMatch(/^<button[^>]*type="button"/);
    expect(html).toContain('disabled=""');
  });

  it('keeps the class that carries the 44px hit area', () => {
    expect(render(<Chip pressed={false}>x</Chip>)).toContain('class="chip"');
  });
});
