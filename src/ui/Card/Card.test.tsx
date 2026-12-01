import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Card } from './Card';

describe('Card', () => {
  it('renders a static card as a div with a base layer and a face', () => {
    const html = render(<Card>Body</Card>);
    expect(html).toMatch(/^<div class="card">/);
    expect(html).toContain('<span class="face">Body</span>');
  });

  it('adds the paper and accent variant classes', () => {
    expect(render(<Card variant="paper">x</Card>)).toContain('card paper');
    expect(render(<Card variant="accent">x</Card>)).toContain('card accent');
  });

  it('renders an interactive card with href as one link', () => {
    const html = render(
      <Card variant="interactive" href="#next">
        x
      </Card>,
    );
    expect(html).toMatch(/^<a class="card interactive" href="#next"/);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain('<button');
  });

  it('renders an interactive card with onClick as one button with aria-pressed', () => {
    const html = render(
      <Card variant="interactive" onClick={() => undefined} selected>
        x
      </Card>,
    );
    expect(html).toMatch(/^<button class="card interactive selected" type="button" aria-pressed="true"/);
  });

  it('exposes the selected state on a link and on a static card with aria-current', () => {
    expect(render(<Card variant="interactive" href="#" selected>x</Card>)).toContain('aria-current="true"');
    expect(render(<Card selected>x</Card>)).toContain('aria-current="true"');
    expect(render(<Card>x</Card>)).not.toContain('aria-current');
  });

  it('renders the meta row only when meta is given', () => {
    expect(render(<Card>x</Card>)).not.toContain('meta');
    expect(render(<Card meta="420 m">x</Card>)).toContain('<span class="meta">420 m</span>');
  });
});
