/// <reference lib="dom" />
import type { Page } from '@playwright/test';
import { advance, expect, openRoute, reachCheckpoint, reachNavigation, startButton } from './trip-support';

/**
 * Walks Welcome to /done once, calling `visit(name)` at each screen and notable state (candidate list, confirmation,
 * the actions sheet, a store checklist, the paused state). Shared by the axe, reduced-motion, tap-target and focus specs.
 */
export async function visitScreens(page: Page, visit: (where: string) => Promise<void>) {
  await page.goto('/');
  await visit('welcome');
  await page.goto('/no-such-page');
  await visit('not-found');
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await visit('assistant');
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await expect(page).toHaveURL(/\/list$/);
  await visit('list');
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page.locator('article[data-product-id]').first()).toBeVisible();
  await visit('discover');
  await page.locator('article[data-product-id]').first().getByRole('button', { name: /^Choose / }).click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  // S12: items without a store ask first; these flows mean to continue.
  const continueAnyway = page.getByRole('button', { name: 'Yes, continue' });
  if (await continueAnyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await continueAnyway.click();
  await expect(page).toHaveURL(/\/start$/);
  await visit('start');
  await page.getByLabel('Describe where you are').fill('I am near the lift');
  await page.getByRole('button', { name: 'Find me' }).click();
  await expect(page.getByRole('group', { name: /Which lift/ })).toBeVisible();
  await visit('start-candidates');
  await page.getByLabel('Describe where you are').fill("I'm in the basement near pillar B12");
  await page.getByRole('button', { name: 'Find me' }).click();
  await page.getByRole('button', { name: 'Yes, this is me' }).waitFor();
  await visit('start-confirm');
  await page.getByRole('button', { name: 'Yes, this is me' }).click();
  await expect(page).toHaveURL(/\/planning$/);
  await visit('planning');
  await openRoute(page);
  // The route cards fade in on scroll; checks such as colour contrast read them once the (finite) fades end.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  await visit('route');
  await startButton(page).click();
  await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
  await visit('navigate');
  await page.getByRole('button', { name: 'More actions' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await visit('navigate-actions');
  await page.keyboard.press('Escape');
  for (let guard = 0; guard < 200 && !/\/store\//.test(page.url()); guard += 1) await reachCheckpoint(page);
  await expect(page).toHaveURL(/\/store\/[^/]+$/);
  await visit('store');
  for (let guard = 0; guard < 600; guard += 1) {
    if (!(await advance(page))) break;
  }
  await expect(page).toHaveURL(/\/done$/);
  await visit('done');
}

/** Opens a real session on /navigate and pauses it. */
export async function visitPaused(page: Page, visit: (where: string) => Promise<void>) {
  await reachNavigation(page);
  await page.getByRole('button', { name: 'Pause' }).first().click();
  await expect(page.getByTestId('paused')).toBeVisible();
  await visit('paused');
}
