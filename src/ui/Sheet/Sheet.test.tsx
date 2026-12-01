import { describe, expect, it } from 'vitest';
import { render } from '../render';
import { Sheet } from './Sheet';

describe('Sheet', () => {
  it('renders a labelled dialog with a grab handle and its content', () => {
    const html = render(
      <Sheet open={false} label="Edit item" onClose={() => undefined}>
        <p>Body</p>
      </Sheet>,
    );
    expect(html).toContain('<dialog');
    expect(html).toContain('aria-label="Edit item"');
    expect(html).toContain('class="grab"');
    expect(html).toContain('<p>Body</p>');
  });

  it('does not render the dialog as open on the server (showModal opens it)', () => {
    const html = render(
      <Sheet open label="Edit item" onClose={() => undefined}>
        x
      </Sheet>,
    );
    expect(html).not.toMatch(/<dialog[^>]*\sopen/);
  });
});
