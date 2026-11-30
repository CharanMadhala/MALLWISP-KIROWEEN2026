import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';
import { render } from '../render';

describe('Button', () => {
  it('renders a native button of type button with a face', () => {
    const html = render(<Button>Go</Button>);
    expect(html).toMatch(/^<button[^>]*type="button"/);
    expect(html).toContain('<span class="');
    expect(html).toContain('Go');
  });

  it('adds class hooks for variant, size, block, icon-only and selected', () => {
    const html = render(
      <Button variant="primary" size="sm" block iconOnly selected aria-label="x">
        i
      </Button>,
    );
    for (const name of ['primary', 'sm', 'block', 'iconOnly', 'selected']) {
      expect(html).toContain(name);
    }
  });

  it('uses the ghost class for the ghost variant', () => {
    expect(render(<Button variant="ghost">g</Button>)).toContain('ghost');
  });

  it('renders native disabled without aria-disabled', () => {
    const html = render(<Button disabled>No</Button>);
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('aria-disabled');
  });

  it('renders blocked as aria-disabled and focusable (no native disabled)', () => {
    const html = render(<Button blocked>Blocked</Button>);
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('disabled=""');
  });

  it('does not call onClick when blocked, and calls it otherwise', () => {
    const handler = vi.fn();
    const blockedEl = Button({ blocked: true, onClick: handler, children: 'x' });
    const preventDefault = vi.fn();
    (blockedEl as { props: { onClick: (e: unknown) => void } }).props.onClick({ preventDefault });
    expect(handler).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalled();

    const openEl = Button({ onClick: handler, children: 'x' });
    (openEl as { props: { onClick: (e: unknown) => void } }).props.onClick({ preventDefault });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('logs a development error for an icon-only button without a label', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const html = render(<Button iconOnly>i</Button>);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('aria-label'));
    expect(html).toContain('<button');
    spy.mockRestore();
  });

  it('does not log when an icon-only button has a label', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <Button iconOnly aria-label="Zoom">
        i
      </Button>,
    );
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
