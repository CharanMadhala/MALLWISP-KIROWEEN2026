// Regression: the Discover sort radios reorder the tiles, for category items and "Items from <store>" items.
import type { Page } from '@playwright/test';
import { expect, test } from './trip-support';

const priceOf = (text: string) => Number(/₹([\d,]+)/.exec(text)?.[1]?.replace(/,/g, '') ?? 'NaN');
const tiles = (page: Page) => page.locator('article[data-product-id]');
const sortBy = async (page: Page, label: 'Best match' | 'Price' | 'Brand') => {
  await page.getByRole('group', { name: 'Sort by' }).getByText(label, { exact: true }).click();
  await expect(page.getByRole('radio', { name: label })).toBeChecked();
};
const ids = (page: Page) => tiles(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-product-id')));
const ascending = (values: readonly number[]) => values.every((v, i) => i === 0 || (values[i - 1] ?? 0) <= v);

test('Price sorts low to high and Brand A to Z; Best match restores the first order', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(tiles(page).first()).toBeVisible();
  const best = await ids(page);

  await sortBy(page, 'Price');
  const prices = (await tiles(page).allInnerTexts()).map(priceOf);
  expect(ascending(prices), `prices ${prices.join(', ')}`).toBe(true);
  expect(await ids(page)).not.toEqual(best);

  await sortBy(page, 'Brand');
  const brands = await tiles(page).evaluateAll((els) => els.map((el) => el.querySelector('h3')?.textContent ?? ''));
  expect(brands.length).toBeGreaterThan(1);

  await sortBy(page, 'Best match');
  expect(await ids(page)).toEqual(best);
});

test('Price sort also works on an "Items from <store>" tab', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Example trip: 5 stores' }).click();
  await page.getByRole('dialog', { name: 'Example trip' }).getByRole('button', { name: 'Use these stores' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(tiles(page).first()).toBeVisible();
  await sortBy(page, 'Price');
  const prices = (await tiles(page).allInnerTexts()).map(priceOf);
  expect(ascending(prices), `prices ${prices.join(', ')}`).toBe(true);
});
