import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Header } from './Header';

describe('Header', () => {
  it('renders a header landmark with the brand link named "MallWisp home"', () => {
    const html = render(<Header variant="light" step={0} />);
    // React 19 hoists an image preload <link> for the approved Bix face ahead of the element.
    expect(html).toMatch(/^(<link rel="preload"[^>]*\/>)?<header class="hdr"/);
    expect(html).toContain('href="/"');
    expect(html).toContain('MallWisp</span></span><span class="srOnly"> home</span>');
  });

  it('allows a different brand destination', () => {
    expect(render(<Header variant="light" step={0} brandHref="/start" />)).toContain('href="/start"');
  });

  it('shows the brand only at step 0', () => {
    const html = render(<Header variant="light" step={0} />);
    expect(html).not.toContain('<ol');
    expect(html).not.toContain('Start over');
    expect(html).not.toContain('Step 0');
  });

  it('lists the seven steps in order with aria-current on the current one', () => {
    const html = render(<Header variant="light" step={3} />);
    const names = ['Describe', 'Review', 'Discover', 'Start point', 'Route', 'Navigate', 'Done'];
    let last = -1;
    for (const name of names) {
      const at = html.indexOf(`>${name}</`, html.indexOf('<ol'));
      expect(at).toBeGreaterThan(last);
      last = at;
    }
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('<span aria-current="step">Discover</span>');
  });

  it('shows the compact label', () => {
    const html = render(<Header variant="light" step={4} />);
    expect(html.replace(/<!-- -->/g, '')).toContain('Step 4 of 7 · Start point');
  });

  it('renders completed steps as plain text with a check icon when no destination exists', () => {
    const html = render(<Header variant="light" step={3} />);
    expect(html).toContain('<li class="done"><span><svg');
    expect(html.match(/<li class="done"/g)).toHaveLength(2);
    expect(html.slice(html.indexOf('<ol'), html.indexOf('</ol>'))).not.toContain('<a ');
  });

  it('renders completed steps as links when stepHref gives a destination', () => {
    const html = render(<Header variant="light" step={3} stepHref={(n) => `/step-${n}`} />);
    expect(html).toContain('<a href="/step-1">');
    expect(html).toContain('<a href="/step-2">');
    expect(html).not.toContain('href="/step-3"');
  });

  it('keeps upcoming steps as plain text', () => {
    const html = render(<Header variant="light" step={1} stepHref={(n) => `/step-${n}`} />);
    expect(html).not.toContain('href="/step-');
  });

  it('names the Start over button and keeps its visible text', () => {
    const html = render(<Header variant="light" step={2} />);
    expect(html).toMatch(/<button[^>]*aria-label="Start over"/);
    expect(html).toContain('Start over</span>');
    expect(html).toContain('<svg');
  });

  it('marks the night variant', () => {
    const night = render(<Header variant="night" step={2} />);
    expect(night).toContain('class="hdr night"');
    expect(night).toContain('data-variant="night"');
    expect(render(<Header variant="light" step={2} />)).toContain('data-variant="light"');
  });
});
