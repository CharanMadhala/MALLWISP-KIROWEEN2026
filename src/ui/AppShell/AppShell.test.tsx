import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('composes the frame, the header, one main landmark and the footer in order', () => {
    const html = render(
      <AppShell header={<header>H</header>} footer={<footer>F</footer>}>
        <p>Body</p>
      </AppShell>,
    );
    expect(html).toBe('<div class="frame"><header>H</header><main class="main"><p>Body</p></main><footer>F</footer></div>');
  });

  it('omits the footer when none is given', () => {
    const html = render(
      <AppShell header={<header>H</header>}>
        <p>Body</p>
      </AppShell>,
    );
    expect(html).not.toContain('<footer');
    expect(html.match(/<main/g)).toHaveLength(1);
  });
});
