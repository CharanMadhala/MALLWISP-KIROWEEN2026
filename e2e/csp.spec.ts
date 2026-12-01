/// <reference lib="dom" />
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function readCspFromNetlifyToml(): string {
  const toml = readFileSync('netlify.toml', 'utf8');
  const match = /Content-Security-Policy = "([^"]+)"/.exec(toml);
  if (match?.[1] === undefined) {
    throw new Error('csp.spec.ts: no Content-Security-Policy value found in netlify.toml.');
  }
  return match[1];
}

async function applyCspAndWatch(page: Page, baseURL: string) {
  const csp = readCspFromNetlifyToml();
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

  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL) && !request.url().startsWith('data:')) foreign.push(request.url());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`securitypolicyviolation: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  return { problems, foreign };
}

for (const path of ['/', '/gallery.html']) {
  test(`${path} raises no CSP violation, console error or cross-origin request`, async ({ page, baseURL }) => {
    const origin = baseURL ?? 'http://127.0.0.1:4173';
    const { problems, foreign } = await applyCspAndWatch(page, origin);

    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // Interact a little so hover and focus styles and any lazy resources load too.
    await page.keyboard.press('Tab');
    await page.waitForLoadState('networkidle');

    const fontsLoaded = await page.evaluate(() =>
      [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
    );
    expect(fontsLoaded.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
    expect(foreign).toEqual([]);
  });
}

test('journey screens and both dialogs raise no CSP violation, console error or cross-origin request', async ({
  page,
  baseURL,
}) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173';
  const { problems, foreign } = await applyCspAndWatch(page, origin);

  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeVisible();
  await page.locator('header').getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('dialog', { name: 'Start over?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/nowhere');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(problems).toEqual([]);
  expect(foreign).toEqual([]);
});
