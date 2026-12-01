/// <reference lib="dom" />
import type { Page } from '@playwright/test';
import { advance, expect, heading, onStoreScreen, reachCheckpoint, reachNavigation, readSession, SESSION_KEY, test } from './trip-support';

const nav = async (page: Page) => (await readSession(page))?.navigation ?? null;

/** Walks to the first store's checklist. */
async function reachFirstStore(page: Page) {
  await reachNavigation(page);
  for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
  await expect(page).toHaveURL(/\/store\/[^/]+$/);
}

/** From a real session on /navigate: marks every stop reached, then opens /done with the given progress. */
async function seedFinished(page: Page, patch: Record<string, unknown>, buy: number) {
  await reachNavigation(page);
  await page.evaluate(
    ([key, extra, count]) => {
      const session = JSON.parse(localStorage.getItem(key) ?? '{}') as {
        completedSteps: string[];
        shoppingList: { id: string }[];
        navigation: { order: string[] } & Record<string, unknown>;
      };
      const reached = session.navigation.order;
      session.completedSteps = [...session.completedSteps, 'navigate'];
      session.navigation = {
        ...session.navigation,
        order: [],
        reachedStopIds: reached,
        arrivedStopId: null,
        purchasedItemIds: session.shoppingList.slice(0, count).map((item) => item.id),
        ...(extra as object),
      };
      localStorage.setItem(key, JSON.stringify(session));
    },
    [SESSION_KEY, patch, buy] as const,
  );
  await page.goto('/done');
  await expect(heading(page)).toBeVisible();
}

/** The checkbox input is visually hidden by design, so a tick is a click on its label. */
const labels = (page: Page) => page.getByRole('list', { name: 'Items to buy here' }).locator('label');

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.describe('Screen 11 store arrival', () => {
  test('arrival opens the store at its own address with nothing ticked, and the page fits the screen', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    const first = (await nav(page))?.order[0] ?? '';
    for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
    await expect(page).toHaveURL(new RegExp(`/store/${first}$`));
    await expect(page.getByTestId('arrived-badge')).toContainText("You've arrived");
    await expect(page.getByText(/stop 1 of \d/)).toBeVisible();
    const boxes = page.getByRole('list', { name: 'Items to buy here' }).getByRole('checkbox');
    expect(await boxes.count()).toBeGreaterThan(0);
    for (let n = 0; n < (await boxes.count()); n += 1) await expect(boxes.nth(n)).not.toBeChecked();
    await expect(page.getByText('demo price').first()).toBeVisible();
    expect((await nav(page))?.purchasedItemIds).toEqual([]);
    await noOverflow(page);
  });

  test('ticking an item and "Store visit complete" are independent, and both survive a refresh', async ({ page }) => {
    test.setTimeout(120_000);
    await reachFirstStore(page);
    const boxes = page.getByRole('list', { name: 'Items to buy here' }).getByRole('checkbox');
    await page.getByRole('button', { name: 'Store visit complete' }).click();
    await expect(page.getByTestId('store-complete')).toBeVisible();
    await expect(boxes.first()).not.toBeChecked();
    expect((await nav(page))?.purchasedItemIds).toEqual([]);
    await labels(page).first().click();
    await expect.poll(async () => (await nav(page))?.purchasedItemIds.length).toBe(1);
    await page.reload();
    await expect(page.getByTestId('store-complete')).toBeVisible();
    await expect(boxes.first()).toBeChecked();
    await labels(page).first().click();
    await expect.poll(async () => (await nav(page))?.purchasedItemIds.length).toBe(0);
    expect((await nav(page))?.doneStoreIds).toHaveLength(1);
  });

  test('a store that has not been reached sends the shopper back to navigation', async ({ page }) => {
    await reachNavigation(page);
    const first = (await nav(page))?.order[0] ?? '';
    await page.goto(`/store/${first}`);
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
  });

  test('Add a facility stop from the store adds it to the route and returns to navigation', async ({ page }) => {
    test.setTimeout(120_000);
    await reachFirstStore(page);
    await page.getByRole('button', { name: 'Add a facility stop' }).click();
    const sheet = page.getByRole('dialog', { name: 'Add a facility stop' });
    await sheet.getByRole('button', { name: 'Washroom' }).click();
    await sheet.getByRole('button', { name: 'Add stop' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    const saved = await nav(page);
    expect(saved?.facilityStopIds).toHaveLength(1);
    expect(saved?.arrivedStopId).toBeNull();
    await expect(page.getByTestId('instruction')).toBeVisible();
  });

  test('Choose another store makes the picked stop next', async ({ page }) => {
    test.setTimeout(120_000);
    await reachFirstStore(page);
    const before = await nav(page);
    await page.getByRole('button', { name: 'Choose another store' }).click();
    const sheet = page.getByRole('dialog', { name: 'Change next destination' });
    await sheet.locator('label').last().click();
    await sheet.getByRole('button', { name: 'Update route' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    expect((await nav(page))?.order[0]).toBe(before?.order.at(-1));
  });

  test('Pause journey from the store keeps progress and shows the paused state', async ({ page }) => {
    test.setTimeout(120_000);
    await reachFirstStore(page);
    await page.getByRole('button', { name: 'Pause journey' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('paused')).toBeVisible();
    expect((await readSession(page))?.paused).toBe(true);
    expect((await nav(page))?.reachedStopIds).toHaveLength(1);
  });
});

test.describe('Screen 12 completion', () => {
  test('buying everything shows "Shopping done!", the lists and the four summary tiles', async ({ page }) => {
    await seedFinished(page, { walkedM: 418, walkedMs: 437_000 }, 3);
    await expect(heading(page)).toHaveText('Shopping done!');
    await expect(page.getByRole('list', { name: 'Bought items' }).getByRole('listitem')).toHaveCount(3);
    await expect(page.getByText('Nothing left. Everything is done.')).toBeVisible();
    const tiles = page.getByRole('group', { name: 'Journey summary' });
    await expect(tiles).toContainText('420 m');
    await expect(tiles).toContainText('8 min');
    await expect(tiles).toContainText('items');
    await expect(tiles).toContainText(/of \d+ visited/);
    await noOverflow(page);
    await page.reload();
    await expect(heading(page)).toHaveText('Shopping done!');
  });

  test('an item that was not ticked stays on "Still on your list"', async ({ page }) => {
    await seedFinished(page, {}, 2);
    await expect(heading(page)).toHaveText('Nearly there.');
    await expect(page.getByRole('list', { name: 'Bought items' }).getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('list', { name: 'Items still on your list' }).getByRole('listitem')).toHaveCount(1);
    await expect(page.getByText('1 item is still on your list')).toBeVisible();
  });

  test('Start a new list clears the session and returns to the welcome screen', async ({ page }) => {
    await seedFinished(page, {}, 1);
    await page.getByRole('button', { name: 'Start a new list' }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await readSession(page)).toBeNull();
  });

  test('Guide me to an exit walks to an entrance with the same engine and hands back to the summary', async ({ page }) => {
    test.setTimeout(120_000);
    await seedFinished(page, {}, 3);
    await page.getByRole('button', { name: 'Guide me to an exit' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
    const started = await nav(page);
    expect(started?.exiting).toBe(true);
    expect(started?.order).toHaveLength(1);
    expect(started?.order[0]).toMatch(/-ENT-/);
    expect(started?.order[0]).not.toMatch(/EXIT|FSTAIR/);
    for (let guard = 0; guard < 200 && !(await page.getByTestId('arrived').isVisible()); guard += 1) await reachCheckpoint(page);
    await expect(page.getByTestId('arrived')).toContainText('Exit reached');
    await expect(page).toHaveURL(/\/navigate$/);
    await page.getByRole('button', { name: 'Back to summary' }).click();
    await expect(page).toHaveURL(/\/done$/);
    await expect(page.getByTestId('exit-reached')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guide me to an exit' })).toHaveCount(0);
    // The exit is not a store, so the stores tile does not count it.
    await expect(page.getByRole('group', { name: 'Journey summary' })).toContainText(/\d+of \d+ visited/);
  });
});

test('the whole demo journey: buy everything, finish and see the summary', async ({ page }) => {
  test.setTimeout(300_000);
  await reachNavigation(page);
  let ticked = 0;
  for (let guard = 0; guard < 600; guard += 1) {
    const more = await advance(page, async () => {
      const boxes = page.getByRole('list', { name: 'Items to buy here' }).getByRole('checkbox');
      const count = await boxes.count();
      for (let n = 0; n < count; n += 1) {
        await labels(page).nth(n).click();
        ticked += 1;
      }
      await page.getByRole('button', { name: 'Store visit complete' }).click();
    });
    if (!more) break;
  }
  await expect(page).toHaveURL(/\/done$/);
  await expect(heading(page)).toHaveText('Shopping done!');
  expect((await nav(page))?.purchasedItemIds).toHaveLength(ticked);
  await expect(page.getByRole('list', { name: 'Bought items' }).getByRole('listitem')).toHaveCount(ticked);
  await expect(page.getByRole('group', { name: 'Journey summary' })).toContainText(/\d+ m/);
  expect(((await nav(page))?.walkedM ?? 0) > 0).toBe(true);
  await noOverflow(page);
});
