// Owner review screenshots for Screens 11 and 12 next to the previews (not baselines).
// Run explicitly: S8_SHOTS=1 npx playwright test completion-screenshots
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { expect, onStoreScreen, reachCheckpoint, reachNavigation, SESSION_KEY, test } from './trip-support';

const OUT = 'docs/testing/s8-screenshots';
test.skip(process.env['S8_SHOTS'] !== '1', 'explicit run only (S8_SHOTS=1)');

test('store arrival and completion', async ({ page }, info) => {
  test.setTimeout(180_000);
  mkdirSync(OUT, { recursive: true });
  const p = info.project.name;
  await reachNavigation(page);
  for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${p}-store-arrived.png`, fullPage: true });
  await page.locator('label').first().click();
  await page.getByRole('button', { name: 'Store visit complete' }).click();
  await expect(page.getByTestId('store-complete')).toBeVisible();
  await page.screenshot({ path: `${OUT}/${p}-store-done.png`, fullPage: true });
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key) ?? '{}') as {
      completedSteps: string[];
      shoppingList: { id: string }[];
      navigation: { order: string[] } & Record<string, unknown>;
    };
    session.completedSteps = [...session.completedSteps, 'navigate'];
    session.navigation = { ...session.navigation, order: [], reachedStopIds: session.navigation.order, arrivedStopId: null, walkedM: 418, walkedMs: 437_000, purchasedItemIds: session.shoppingList.map((i) => i.id) };
    localStorage.setItem(key, JSON.stringify(session));
  }, SESSION_KEY);
  await page.goto('/done');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${p}-done-all.png`, fullPage: true });
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { navigation: { purchasedItemIds: string[] } };
    session.navigation.purchasedItemIds = session.navigation.purchasedItemIds.slice(1);
    localStorage.setItem(key, JSON.stringify(session));
  }, SESSION_KEY);
  await page.reload();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${p}-done-remaining.png`, fullPage: true });
});

test('design previews', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  for (const [file, state] of [
    ['11-store', 'normal'],
    ['11-store', 'done'],
    ['12-done', 'normal'],
    ['12-done', 'remaining'],
  ] as const) {
    await page.goto(`${pathToFileURL(resolve(`design/previews/${file}.html`)).href}?state=${state}`);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${OUT}/${info.project.name}-preview-${file}-${state}.png`, fullPage: true });
  }
});
