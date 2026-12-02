// Owner review screenshots of the storefront stickers (roadmap F-03): the comparison page and the app screens that show them.
// Run explicitly: F3_SHOTS=1 npx playwright test sticker-screenshots --project=mobile --project=desktop
import { mkdirSync } from 'node:fs';
import { expect } from '@playwright/test';
import { visitScreens } from './quality-support';
import { test } from './trip-support';

const OUT = 'docs/testing/f3-screenshots';
test.skip(process.env['F3_SHOTS'] !== '1', 'explicit run only (F3_SHOTS=1)');

test('comparison page', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await page.goto('/stickers.html');
  await expect(page.locator('[data-sticker]').first()).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${info.project.name}-comparison.png`, fullPage: true });
});

test('app screens with the default sticker and the small variant', async ({ page }, info) => {
  test.setTimeout(300_000);
  mkdirSync(OUT, { recursive: true });
  const p = info.project.name;
  const wanted = new Set(['planning', 'route', 'store', 'done']);
  await visitScreens(page, async (where) => {
    if (!wanted.has(where)) return;
    // Route stop cards hide the sticker on phones (approved route design), so only require it to be in the page.
    await expect(page.locator('[data-sticker]').first()).toBeAttached();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/${p}-${where}.png`, fullPage: true });
  });
});
