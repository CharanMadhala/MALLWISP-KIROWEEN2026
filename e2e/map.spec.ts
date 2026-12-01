/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

import { blockWebGl, watchWithCsp } from './map-support';

const FRAME_LABEL = 'Schematic map, not an official floor plan';

test('the map loads, shows five floor tabs, switches floor and draws the route', async ({ page, baseURL }) => {
  const { problems, foreign } = await watchWithCsp(page, baseURL ?? 'http://127.0.0.1:4173');
  await page.goto('/map.html');

  const wrap = page.locator('[data-renderer]');
  await expect(wrap).toHaveAttribute('data-renderer', 'webgl');
  await expect(wrap).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });

  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(5);
  await expect(tabs).toHaveText(['LGF', 'UGF', 'FF', 'SF', 'TF']);
  await expect(page.getByText(FRAME_LABEL)).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(wrap).toHaveAttribute('role', 'img');

  // The demo route (LGF start, stops on FF and SF) has line points on the floors it crosses.
  await expect(wrap).toHaveAttribute('data-active-floor', 'LGF');
  const lgfPoints = Number(await wrap.getAttribute('data-route-points'));
  expect(lgfPoints).toBeGreaterThan(1);
  await expect(wrap).toHaveAttribute('data-route-floors', /LGF.*FF.*SF|LGF.*UGF.*FF.*SF/);

  await page.getByRole('tab', { name: 'FF' }).click();
  await expect(wrap).toHaveAttribute('data-active-floor', 'FF');
  await expect(page.getByRole('tab', { name: 'FF' })).toHaveAttribute('aria-selected', 'true');
  expect(Number(await wrap.getAttribute('data-route-points'))).toBeGreaterThan(1);

  // A floor without route line reports zero points. TF is not on the demo route.
  await page.getByRole('tab', { name: 'TF' }).click();
  await expect(wrap).toHaveAttribute('data-route-points', '0');

  // The side view slab buttons switch floors too.
  await page.getByRole('button', { name: 'FF has stops, First Floor' }).click();
  await expect(wrap).toHaveAttribute('data-active-floor', 'FF');

  // Route toggle removes the line.
  await page.getByRole('button', { name: 'Route', exact: true }).click();
  await page.getByRole('tab', { name: 'FF' }).click();
  await expect(wrap).toHaveAttribute('data-route-points', '0');

  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
  expect(foreign).toEqual([]);
});

test('the fixture layout renders without code changes', async ({ page }) => {
  await page.goto('/map.html?data=fixture');
  const wrap = page.locator('[data-renderer]');
  await expect(wrap).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });
  await expect(page.getByRole('tab')).toHaveCount(1);
});

test('shows the fallback notice and the frame label when WebGL is blocked', async ({ page, baseURL }) => {
  const { problems } = await watchWithCsp(page, baseURL ?? 'http://127.0.0.1:4173');
  await blockWebGl(page);
  await page.goto('/map.html');
  await expect(page.locator('[data-renderer]')).toHaveAttribute('data-renderer', 'fallback');
  await expect(page.getByText('The 3D map is unavailable on this device. Use the steps list.')).toBeVisible();
  await expect(page.getByText(FRAME_LABEL)).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  // Floor tabs still work without WebGL.
  await page.getByRole('tab', { name: 'SF' }).click();
  await expect(page.locator('[data-renderer]')).toHaveAttribute('data-active-floor', 'SF');
  expect(await page.evaluate(() => (window as unknown as { __mapPerf?: { status: string } }).__mapPerf?.status)).toBe('unavailable');
  expect(problems).toEqual([]);
});

test('the production entry never loads Three.js', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() === 'script') scripts.push(r.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(scripts.some((u) => /ThreeMapRenderer/.test(u))).toBe(false);
});
