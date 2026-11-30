import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Notice } from './Notice';

const icon = <svg aria-hidden="true" />;

describe('Notice', () => {
  it('uses role alert for the error variant', () => {
    const html = render(
      <Notice variant="error" icon={icon} title="Error">
        Bad
      </Notice>,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('notice error');
  });

  it.each(['info', 'warning', 'success'] as const)('uses role status for the %s variant', (variant) => {
    const html = render(
      <Notice variant={variant} icon={icon}>
        Ok
      </Notice>,
    );
    expect(html).toContain('role="status"');
    expect(html).toContain(`notice ${variant}`);
  });

  it('renders the icon, the optional title and the message', () => {
    const html = render(
      <Notice variant="info" icon={icon} title="Info">
        Demo answers
      </Notice>,
    );
    expect(html).toContain('<svg');
    expect(html).toContain('<p class="title">Info</p>');
    expect(html).toContain('<p class="message">Demo answers</p>');
  });

  it('omits the title element when no title is given', () => {
    expect(
      render(
        <Notice variant="info" icon={icon}>
          x
        </Notice>,
      ),
    ).not.toContain('class="title"');
  });
});
