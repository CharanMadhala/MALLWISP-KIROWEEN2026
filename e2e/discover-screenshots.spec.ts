// Owner review screenshots (not baselines). Run explicitly: S5_SHOTS=1 npx playwright test discover-screenshots
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const OUT = 'docs/testing/s5-screenshots';
test.skip(process.env['S5_SHOTS'] !== '1', 'explicit run only (S5_SHOTS=1)');

function item(id: number, name: string, category: string, extra: object = {}) {
  return { id: `item-${String(id)}`, name, category, brands: [], attributes: {}, flagged: false, source: 'demo', ...extra };
}

async function open(page: Page, list: object[]) {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => {
      localStorage.setItem(key, value);
    },
    [
      'mallwisp.session',
      JSON.stringify({
        schemaVersion: 5,
        completedSteps: ['welcome', 'assistant', 'list'],
        selectedStoreId: null,
        paused: false,
        shoppingList: list,
        assistantDraft: '',
        chosenProducts: {},
        start: null,
        preference: 'escalator',
        manualOrder: null,
        removedStoreIds: [],
        navigation: null,
      }),
    ] as const,
  );
  await page.goto('/discover');
  await page.evaluate(() => document.fonts.ready);
}

const demo = [
  item(1, 'Running shoes', 'footwear.running-shoes', { brands: ['Nike', 'Adidas'], budgetRupees: 4000 }),
  item(2, 'Formal shirt', 'apparel.formal-shirts', { attributes: { occasion: 'office' } }),
  item(3, 'Birthday gift', 'gifts.birthday', { budgetRupees: 2000 }),
];

test('normal', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await open(page, demo);
  await expect(page.locator('article[data-product-id]').first()).toBeVisible();
  await page.screenshot({ path: `${OUT}/${info.project.name}-normal.png`, fullPage: true });
});

test('chosen and comparing', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await open(page, demo);
  const toggles = page.locator('article button[aria-label^="Compare "]');
  await toggles.nth(0).click();
  await toggles.nth(1).click();
  await page.locator('article').first().getByRole('button', { name: /^Choose / }).click();
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await page.screenshot({ path: `${OUT}/${info.project.name}-compare.png`, fullPage: false });
});

test('no match and approximate', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await open(page, [item(1, 'Rocket fuel', 'unsupported'), item(2, 'Nike running', 'unknown')]);
  await page.screenshot({ path: `${OUT}/${info.project.name}-no-match.png`, fullPage: true });
  await page.getByRole('tab', { name: /Nike running/ }).click();
  await page.screenshot({ path: `${OUT}/${info.project.name}-approximate.png`, fullPage: true });
});

test('design preview', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await page.goto(pathToFileURL(resolve('design/previews/04-discover.html')).href);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${info.project.name}-preview.png`, fullPage: true });
});
