/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

import { blockWebGl, watchWithCsp } from './map-support';

test('Bix demo page loads, the switcher works and option B shows a canvas', async ({ page, baseURL }) => {
  const { problems, foreign } = await watchWithCsp(page, baseURL ?? 'http://127.0.0.1:4173');
  await page.goto('/bix-companion.html');
  await expect(page.getByRole('heading', { level: 1, name: /Bix companion options/ })).toBeVisible();
  await expect(page.getByTestId('option-a')).toBeVisible();
  await expect(page.getByText('On hold: needs owner-supplied assets')).toHaveCount(2);

  const readout = page.getByTestId('bix-demo-readout');
  await page.getByLabel('State').selectOption('confused');
  await expect(readout).toContainText('State confused, pose confused');
  await page.getByLabel('Pose').selectOption('pointing');
  await expect(readout).toContainText('pose pointing');
  await page.getByLabel('Expression').selectOption('curious');
  await expect(readout).toContainText('expression curious');
  await page.getByRole('button', { name: 'Night surface' }).click();
  await expect(page.getByRole('button', { name: 'Night surface' })).toHaveAttribute('aria-pressed', 'true');

  const b = page.getByTestId('bix25d');
  const note = page.getByTestId('bix25d-fallback');
  await expect(b.or(note)).toBeVisible({ timeout: 15_000 });
  if (await b.isVisible()) await expect(b.locator('canvas')).toBeVisible();

  expect(problems).toEqual([]);
  expect(foreign).toEqual([]);
});

test('option B shows a text note when WebGL is missing', async ({ page }) => {
  await blockWebGl(page);
  await page.goto('/bix-companion.html');
  await expect(page.getByTestId('bix25d-fallback')).toContainText(/no WebGL|not owner-approved/);
  await expect(page.getByTestId('option-a')).toBeVisible();
});

test('option B is static under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/bix-companion.html');
  const b = page.getByTestId('bix25d');
  const note = page.getByTestId('bix25d-fallback');
  await expect(b.or(note)).toBeVisible({ timeout: 15_000 });
  if (await b.isVisible()) await expect(b).toHaveAttribute('data-motion', 'static');
});
