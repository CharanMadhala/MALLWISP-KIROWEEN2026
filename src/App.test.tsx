import { renderToStaticMarkup } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { createRoutes } from './app/routes';
import { sessionStore } from './app/session-store';

async function renderAt(path: string): Promise<{ status: number; location: string | null; html: string }> {
  const handler = createStaticHandler(createRoutes(sessionStore));
  const context = await handler.query(new Request(`http://localhost${path}`));
  if (context instanceof Response) {
    return { status: context.status, location: context.headers.get('Location'), html: '' };
  }
  const router = createStaticRouter(handler.dataRoutes, context);
  return {
    status: context.statusCode,
    location: null,
    html: renderToStaticMarkup(<StaticRouterProvider router={router} context={context} hydrate={false} />),
  };
}

describe('App routes', () => {
  it('renders the welcome screen with one h1 and both start actions', async () => {
    sessionStore.getState().reset();
    const { html } = await renderAt('/');
    expect(html.match(/<h1[^>]*>/g)).toHaveLength(1);
    expect(html).toContain('Your personal mall guide');
    expect(html).toContain('Start shopping');
    expect(html).toContain('Try demo shopping list');
    expect(html).toMatch(/<a [^>]*href="\/"><span[^>]*>.*MallWisp<\/span><\/span><span class="[^"]*srOnly[^"]*"> home<\/span><\/a>/);
  });

  it('redirects a deep link to the earliest incomplete step', async () => {
    sessionStore.getState().reset();
    const result = await renderAt('/route');
    expect(result.status).toBe(302);
    expect(result.location).toBe('/');
  });

  it('renders an allowed screen with the night header and the step number', async () => {
    sessionStore.getState().reset();
    sessionStore.getState().completeStep('welcome');
    const { html } = await renderAt('/assistant');
    expect(html).toMatch(/<h1[^>]*>What do you need today\?<\/h1>/);
    expect(html).toContain('data-variant="night"');
    expect(html).toContain('Step 1 of 7');
    sessionStore.getState().reset();
  });

  it('renders the list screen with an empty-list prompt when the assistant is done', async () => {
    sessionStore.getState().reset();
    sessionStore.getState().completeStep('welcome');
    sessionStore.getState().completeStep('assistant');
    const { html } = await renderAt('/list');
    expect(html).toMatch(/<h1[^>]*>Check your list<\/h1>/);
    expect(html).toContain('Your list is empty');
    sessionStore.getState().reset();
  });

  it('renders the not-found page for an unknown URL', async () => {
    const { html } = await renderAt('/nope');
    expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/);
    expect(html).toContain('href="/"');
  });
});
