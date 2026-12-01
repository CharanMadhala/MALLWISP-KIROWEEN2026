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
  it('renders the welcome placeholder with one h1 and a Start shopping action', async () => {
    sessionStore.getState().reset();
    const { html } = await renderAt('/');
    expect(html.match(/<h1[^>]*>/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*>Welcome<\/h1>/);
    expect(html).toContain('Start shopping');
    expect(html).toContain('Placeholder screen. The real screen is built in a later sprint.');
    expect(html).toContain('MallWisp home');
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
    expect(html).toMatch(/<h1[^>]*>Shopping assistant<\/h1>/);
    expect(html).toContain('data-variant="night"');
    expect(html).toContain('Step 1 of 7');
    sessionStore.getState().reset();
  });

  it('renders the not-found page for an unknown URL', async () => {
    const { html } = await renderAt('/nope');
    expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/);
    expect(html).toContain('href="/"');
  });
});
