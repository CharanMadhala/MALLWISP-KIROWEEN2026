/// <reference lib="dom" />
import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

/** Same pattern as csp.spec.ts: serve documents with the netlify.toml policy and collect problems. */
export async function watchWithCsp(page: Page, baseURL: string) {
  const toml = readFileSync('netlify.toml', 'utf8');
  const csp = /Content-Security-Policy = "([^"]+)"/.exec(toml)?.[1];
  if (csp === undefined) throw new Error('map e2e: no Content-Security-Policy in netlify.toml.');
  const problems: string[] = [];
  const foreign: string[] = [];
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) foreign.push(r.url());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`securitypolicyviolation: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return { problems, foreign };
}

/** Makes every WebGL context request fail, as on a device without WebGL2. */
export async function blockWebGl(page: Page) {
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the right `this` through Function.call below
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, ...rest: unknown[]) {
      if (id === 'webgl2' || id === 'webgl' || id === 'experimental-webgl') return null;
      return (original as (...args: unknown[]) => unknown).call(this, id, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}
