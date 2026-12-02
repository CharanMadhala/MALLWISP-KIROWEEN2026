/// <reference lib="dom" />
import type { Page } from '@playwright/test';
import { expect, heading, openRoute, reachPlanning, readSession, startButton, test } from './trip-support';

const stops = (page: Page) => page.locator('article[data-store-id]');
const storeIds = async (page: Page) => stops(page).evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-store-id') ?? ''));

test.describe('Screen 5 planning', () => {
  test('ticks the four real stages, fills the stops lane and opens the route (9.7)', async ({ page }) => {
    await reachPlanning(page);
    await expect(heading(page)).toBeVisible();
    const stages = page.getByRole('list', { name: 'Planning stages' }).getByRole('listitem');
    await expect(stages).toHaveCount(4);
    await expect(stages.nth(0)).toContainText('Finding your stores');
    await expect(stages.nth(3)).toContainText('Preparing checkpoints');
    // Each stage is shown for at least 600 ms, so the whole run takes at least 2.4 s and ends ready.
    const began = Date.now();
    await expect(heading(page)).toHaveText('Your route is ready', { timeout: 15_000 });
    expect(Date.now() - began).toBeGreaterThan(1500);
    for (let n = 0; n < 4; n += 1) await expect(stages.nth(n)).toContainText('(done)');
    await expect(page.getByText('Your stops, in order')).toBeVisible();
    expect(await page.locator('ol li b').count()).toBeGreaterThan(0);
    expect(await readSession(page)).toMatchObject({ completedSteps: expect.not.arrayContaining(['planning']) });
    await page.getByRole('button', { name: 'See my route' }).click();
    await expect(page).toHaveURL(/\/route$/);
    expect(await readSession(page)).toMatchObject({ completedSteps: expect.arrayContaining(['planning']) });
  });

  test('Skip animation ends it at once', async ({ page }) => {
    await reachPlanning(page);
    await page.getByRole('button', { name: 'Skip animation' }).click();
    await expect(heading(page)).toHaveText('Your route is ready');
    await expect(page.getByRole('button', { name: 'Skip animation' })).toHaveCount(0);
  });

  test('a stored start that is not on the map shows the problem and does not complete planning (9.8)', async ({ page }) => {
    await reachPlanning(page);
    await page.evaluate((key) => {
      const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { start: { nodeId: string } };
      session.start.nodeId = 'LGF-N999';
      localStorage.setItem(key, JSON.stringify(session));
    }, 'mallwisp.session');
    await page.reload();
    await expect(heading(page)).toHaveText("Something doesn't connect", { timeout: 15_000 });
    await expect(page.getByText("A valid route can't be made")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change start' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'See my route' })).toHaveCount(0);
    expect(await readSession(page)).toMatchObject({ completedSteps: expect.not.arrayContaining(['planning']) });
    await page.getByRole('button', { name: 'Change start' }).click();
    await expect(page).toHaveURL(/\/start$/);
  });
});

test.describe('Screen 8 route summary', () => {
  test('shows the route grouped by floor with totals, connectors and the honesty label (9.9)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const sections = page.locator('section[data-floor]');
    expect(await sections.count()).toBeGreaterThanOrEqual(2);
    await expect(sections.first()).toContainText('Lower Ground');
    await expect(sections.first()).toContainText('Pillar B12');
    await expect(page.getByText(/^(Escalator|Lift|Public stairs) (up|down) to /).first()).toBeVisible();
    const summary = page.getByRole('complementary', { name: 'Route summary' });
    await expect(summary).toContainText('Distance');
    await expect(summary).toContainText(/\d+ m/);
    await expect(summary).toContainText(/\d+ min/);
    await expect(page.getByText('Fire stairs are never used for routes.')).toBeVisible();
    const ids = await storeIds(page);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(ids.length).toBeLessThanOrEqual(8);
    await expect(startButton(page)).toBeVisible();
  });

  test('changing the preference recalculates, shows the loader and keeps the choice (9.10)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const group = page.getByRole('group', { name: 'Moving between floors' });
    await expect(group.getByRole('radio', { name: 'Escalators' })).toBeChecked();
    await group.getByText('Lifts').click();
    await expect(page.getByText('Recalculating your route…')).toBeVisible();
    await expect(page.getByText('Recalculating your route…')).toHaveCount(0);
    await expect(group.getByRole('radio', { name: 'Lifts' })).toBeChecked();
    await expect(page.getByText(/^Lift (up|down) to /).first()).toBeVisible();
    expect((await readSession(page))?.preference).toBe('lift');
    await page.reload();
    await expect(group.getByRole('radio', { name: 'Lifts' })).toBeChecked();
    await group.getByText('Public stairs').click();
    await expect(page.getByText(/^Public stairs (up|down) to /).first()).toBeVisible();
  });

  test('reorder switches to the shopper order, and Best order returns to the optimised one (9.11)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const before = await storeIds(page);
    expect(before.length).toBeGreaterThanOrEqual(2);
    await expect(page.getByRole('button', { name: 'Best order' })).toHaveCount(0);
    const first = stops(page).first();
    await expect(first.getByRole('button', { name: /^Move .* up$/ })).toBeDisabled();
    await first.getByRole('button', { name: /^Move .* down$/ }).click();
    await expect(page.getByRole('button', { name: 'Best order' })).toBeVisible();
    await expect.poll(() => storeIds(page)).toEqual([before[1], before[0], ...before.slice(2)]);
    expect((await readSession(page))?.manualOrder).toEqual([before[1], before[0], ...before.slice(2)]);
    // The shopper's order survives a reload.
    await page.reload();
    await expect.poll(() => storeIds(page)).toEqual([before[1], before[0], ...before.slice(2)]);
    await page.getByRole('button', { name: 'Best order' }).click();
    await expect(page.getByRole('button', { name: 'Best order' })).toHaveCount(0);
    await expect.poll(() => storeIds(page)).toEqual(before);
    expect((await readSession(page))?.manualOrder).toBeNull();
  });

  test('removing stops recalculates and the last stop cannot be removed (9.12)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const before = await storeIds(page);
    const itemsBefore = (await readSession(page))?.shoppingList.length;
    const removed = before[0] ?? '';
    await page.locator(`article[data-store-id="${removed}"]`).getByRole('button', { name: /^Remove / }).click();
    await expect.poll(async () => (await storeIds(page)).length).toBe(before.length - 1);
    expect(await storeIds(page)).not.toContain(removed);
    const session = await readSession(page);
    expect(session?.removedStoreIds).toEqual([removed]);
    // The shopping list is untouched.
    expect(session?.shoppingList.length).toBe(itemsBefore);
    // Remove down to one.
    while ((await storeIds(page)).length > 1) {
      await stops(page).first().getByRole('button', { name: /^Remove / }).click();
      await page.waitForTimeout(350);
    }
    const last = stops(page).first().getByRole('button', { name: /^Remove / });
    await expect(last).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByText('A trip needs at least one store, so the last one cannot be removed.')).toBeVisible();
    await last.click({ force: true });
    expect((await storeIds(page)).length).toBe(1);
  });

  test('Switch store opens discovery on that item (9.13)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    await stops(page).first().getByRole('button', { name: /^Switch store for / }).click();
    await expect(page).toHaveURL(/\/discover$/);
    await expect(heading(page)).toHaveText('Matches for your list');
  });

  test('Start navigation completes the route step and opens navigation; refresh on /route keeps the plan (9.14)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const before = await storeIds(page);
    await page.reload();
    await expect(page).toHaveURL(/\/route$/);
    await expect.poll(() => storeIds(page)).toEqual(before);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/navigate$/);
    expect(await readSession(page)).toMatchObject({ completedSteps: expect.arrayContaining(['route']) });
  });

  test('has no horizontal overflow and every control has a name (9.15)', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const unnamed = await page.locator('main button:visible').evaluateAll((buttons) => buttons.filter((b) => (b.textContent ?? '').trim() === '' && !b.getAttribute('aria-label')).length);
    expect(unnamed).toBe(0);
  });

  test('keyboard: the preference radios move with the arrow keys', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const group = page.getByRole('group', { name: 'Moving between floors' });
    await group.getByRole('radio', { name: 'Escalators' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(group.getByRole('radio', { name: 'Lifts' })).toBeChecked();
    await expect(group.getByRole('radio', { name: 'Lifts' })).toBeFocused();
  });
});

test.describe('S6 accessibility', () => {
  test('reduced motion: the planning lane does not animate, and the live regions are present', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await reachPlanning(page);
    await expect(page.locator('p[aria-live="polite"]').first()).toBeAttached();
    await page.getByRole('button', { name: 'Skip animation' }).click();
    const duration = await page.locator('main ol li').last().evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration.split(',').every((d) => parseFloat(d) <= 0.001)).toBe(true);
    await page.getByRole('button', { name: 'See my route' }).click();
    await expect(page.getByRole('status').filter({ hasText: /^Route ready:/ })).toBeAttached();
  });

  test('keyboard only: reach and press Start from the route summary with a visible focus ring', async ({ page }) => {
    await reachPlanning(page);
    await page.getByRole('button', { name: 'Skip animation' }).click();
    await page.getByRole('button', { name: 'See my route' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/route$/);
    await expect(page.locator('article[data-store-id]').first()).toBeVisible();
    const start = page.getByRole('button', { name: /^Start( navigation)?$/ }).locator('visible=true');
    for (let n = 0; n < 60; n += 1) {
      await page.keyboard.press('Tab');
      if (await start.evaluate((el) => el === document.activeElement).catch(() => false)) break;
    }
    await expect(start).toBeFocused();
    const outline = await start.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/navigate$/);
  });
});
