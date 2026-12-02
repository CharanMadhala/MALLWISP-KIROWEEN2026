// Owner review screenshots for Screens 9 and 10 next to the preview (not baselines).
// Run explicitly: S7_SHOTS=1 npx playwright test navigation-screenshots
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { blockWebGl } from './map-support';
import { expect, reachNavigation, test } from './trip-support';

const OUT = 'docs/testing/s7-screenshots';
test.skip(process.env['S7_SHOTS'] !== '1', 'explicit run only (S7_SHOTS=1)');

test('navigation: normal, steps, more actions, somewhere else, paused', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  const p = info.project.name;
  await reachNavigation(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${p}-nav-normal.png`, fullPage: true });
  await page.getByRole('tab', { name: 'Steps list' }).click();
  await page.screenshot({ path: `${OUT}/${p}-nav-steps.png`, fullPage: true });
  await page.getByRole('tab', { name: 'Next step' }).click();
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${p}-nav-more.png` });
  await page.getByRole('button', { name: /I'm somewhere else/ }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${p}-nav-else.png` });
  await page.getByRole('dialog', { name: 'Where are you now?' }).getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByTestId('paused')).toBeVisible();
  await page.screenshot({ path: `${OUT}/${p}-nav-paused.png`, fullPage: true });
});

test('navigation: map unavailable', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await blockWebGl(page);
  await reachNavigation(page);
  await expect(page.getByText('The map is not available on this device')).toBeVisible();
  await page.screenshot({ path: `${OUT}/${info.project.name}-nav-mapfail.png`, fullPage: true });
});

test('design preview', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  for (const state of ['normal', 'paused', 'mapfail']) {
    await page.goto(`${pathToFileURL(resolve('design/previews/09-navigate.html')).href}?state=${state}`);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${info.project.name}-preview-09-${state}.png`, fullPage: true });
  }
});
