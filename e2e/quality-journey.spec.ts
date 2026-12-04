/// <reference lib="dom" />
// S9a (I-15): the whole demo scenario with no seeded session, plus the main failure paths. The AI endpoints are blocked
// on purpose, so the scripted demo fallback answers. Console errors fail every test (see trip-support).
import type { Page } from '@playwright/test';
import { advance, expect, heading, openRoute, reachPlanning, readSession, SESSION_KEY, startButton, test } from './trip-support';

const labels = (page: Page) => page.getByRole('list', { name: 'Items to buy here' }).locator('label');

test.describe('Full demo journey, unseeded', () => {
  test('Welcome to /done through every real screen using the demo prompt, with purchases recorded', async ({ page }) => {
    test.setTimeout(300_000);
    await page.goto('/');
    await expect(heading(page)).toBeVisible();
    await page.getByRole('button', { name: 'Try demo shopping list' }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    await page.getByRole('button', { name: 'Understand my list' }).click();
    await expect(page).toHaveURL(/\/list$/);
    await expect(page.getByText('Using demo answers because AI is unavailable.')).toHaveCount(0);
    const list = page.getByRole('list', { name: 'Items' });
    for (const name of ['Running shoes', 'Formal shirt', 'Birthday gift']) await expect(list).toContainText(name);
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    await expect(page.locator('article[data-product-id]').first()).toBeVisible();
    const tabs = page.getByRole('tablist', { name: 'Shopping items' }).getByRole('tab');
    await expect(tabs).toHaveCount(3);
    for (let n = 0; n < 3; n += 1) {
      await tabs.nth(n).click();
      await expect(tabs.nth(n)).toHaveAttribute('aria-selected', 'true');
      await page.locator('article[data-product-id]').first().getByRole('button', { name: /^Choose / }).click();
      await expect(page.locator('article[data-product-id]').first().getByRole('button', { name: /^Chosen/ })).toBeVisible();
    }
    await page.getByRole('button', { name: /^Continue/ }).click();
    // S12: items without a store ask first; these flows mean to continue.
    const continueAnyway = page.getByRole('button', { name: 'Yes, continue' });
    if (await continueAnyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await continueAnyway.click();
    await expect(page).toHaveURL(/\/start$/);
    await page.getByLabel('Describe where you are').fill("I'm in the basement near pillar B12");
    await page.getByRole('button', { name: 'Find me' }).click();
    await page.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page).toHaveURL(/\/planning$/);
    await openRoute(page);
    await expect(page.getByText(/Schematic map, not an official floor plan/).first()).toBeVisible();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
    const planned = (await readSession(page))?.navigation?.order ?? [];
    expect(planned.length).toBeGreaterThanOrEqual(2);
    let sawStore = false;
    for (let guard = 0; guard < 600; guard += 1) {
      const more = await advance(page, async () => {
        sawStore = true;
        const count = await labels(page).count();
        for (let n = 0; n < count; n += 1) await labels(page).nth(n).click();
        await page.getByRole('button', { name: 'Store visit complete' }).click();
      });
      if (!more) break;
    }
    expect(sawStore).toBe(true);
    await expect(page).toHaveURL(/\/done$/);
    await expect(page.getByRole('heading', { name: 'Bought' })).toBeVisible();
    const saved = await readSession(page);
    expect(saved?.navigation?.reachedStopIds).toEqual(expect.arrayContaining(planned));
    expect(saved?.navigation?.purchasedItemIds.length).toBe(saved?.shoppingList.length);
    expect(saved?.navigation?.skippedStopIds).toEqual([]);
  });
});

test.describe('Error paths', () => {
  test('AI unavailable: the typed text is kept and the demo list still works', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start shopping' }).click();
    const box = page.getByLabel('Your shopping list');
    await box.fill('two blue umbrellas under 900 rupees');
    await page.getByRole('button', { name: 'Understand my list' }).click();
    await expect(page.getByRole('alert')).toContainText('Your text is safe');
    await expect(box).toHaveValue('two blue umbrellas under 900 rupees');
    await page.getByRole('button', { name: 'Use demo list' }).click();
    await expect(page).toHaveURL(/\/list$/);
  });

  test('ambiguous location: candidates are shown and there is no route until one is confirmed', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start shopping' }).click();
    await page.getByRole('button', { name: 'Use demo list' }).click();
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await page.locator('article[data-product-id]').first().getByRole('button', { name: /^Choose / }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    // S12: items without a store ask first; these flows mean to continue.
    const continueAnyway = page.getByRole('button', { name: 'Yes, continue' });
    if (await continueAnyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await continueAnyway.click();
    await page.getByLabel('Describe where you are').fill('I am near the lift');
    await page.getByRole('button', { name: 'Find me' }).click();
    const group = page.getByRole('group', { name: /Which lift/ });
    await expect(group).toBeVisible();
    expect(await group.getByRole('radio').count()).toBeGreaterThan(1);
    expect((await readSession(page))?.start).toBeNull();
    await page.goto('/route');
    await expect(page).toHaveURL(/\/start$/);
    await expect(page.getByRole('button', { name: 'Yes, this is me' })).toHaveCount(0);
  });

  test('connected data: the same journey plans a route when the seam is off (control)', async ({ page }) => {
    await reachPlanning(page);
    await expect(page.getByRole('button', { name: 'See my route' })).toBeVisible({ timeout: 20_000 });
  });

  test('disconnected route: a clear message and navigation cannot start', async ({ page }) => {
    // Test seam (gallery build only): the named patch removes every lift, escalator and staircase from the loaded graph.
    await page.addInitScript("window.__mallwispTestSeam = 'no-connectors';");
    await reachPlanning(page);
    await expect(heading(page)).toHaveText("Something doesn't connect", { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'See my route' })).toHaveCount(0);
    expect((await readSession(page))?.completedSteps).not.toContain('planning');
    await page.goto('/navigate');
    await expect(page).not.toHaveURL(/\/navigate$/);
  });

  test('invalid saved session: a notice is shown and a fresh session starts', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((key) => localStorage.setItem(key, '{"schemaVersion":1,"completedSteps":["welcome"]}'), SESSION_KEY);
    await page.reload();
    await expect(page.getByText('We could not restore your saved session, so we started a new one.')).toBeVisible();
    await expect(heading(page)).toBeVisible();
  });

  test('refresh mid-journey keeps the step and the data', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const before = await readSession(page);
    await page.reload();
    await expect(page).toHaveURL(/\/route$/);
    await expect(page.locator('[data-store-id]').first()).toBeVisible();
    expect((await readSession(page))?.chosenProducts).toEqual(before?.chosenProducts);
  });
});
