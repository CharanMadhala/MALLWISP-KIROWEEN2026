import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App', () => {
  it('renders an h1 whose text includes "MallWisp"', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toMatch(/<h1[^>]*>[^<]*MallWisp[^<]*<\/h1>/);
  });
});
