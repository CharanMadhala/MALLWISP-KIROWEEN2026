// S12 round 3: store items, visit-only stops, the example trip, the restaurant stop, facility stickers and the
// Start point AI note. Screenshots go to test-results/ (git-ignored) for a visual check.
import type { Page } from '@playwright/test';
import { expect, heading, onStoreScreen, openNavigation, openRoute, reachCheckpoint, readSession, test } from './trip-support';

const shot = (page: Page, name: string, project: string) => page.screenshot({ path: `test-results/s12-shots/${project}-${name}.png` });

async function openDescribe(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await expect(page).toHaveURL(/\/assistant$/);
}

test.describe('S12 stores and restaurants', () => {
  test('the example trip fills five store items by floor, Discover shows only that store, visits need no choice', async ({ page }, info) => {
    let aiCalls = 0;
    await page.route('**/.netlify/functions/**', (route) => {
      aiCalls += 1;
      return route.abort();
    });
    await openDescribe(page);
    await page.getByRole('button', { name: 'Example trip: 5 stores' }).click();
    const sheet = page.getByRole('dialog', { name: 'Example trip' });
    const names = sheet.getByRole('list', { name: 'Stores in the example trip' }).getByRole('checkbox');
    await expect(names).toHaveCount(5);
    await expect(sheet.getByRole('list', { name: 'Stores in the example trip' })).toContainText(/Giftwala[\s\S]*Skin Ritual[\s\S]*Nike Store[\s\S]*Spice Terrace Restaurant[\s\S]*Game Zone Arcade/);
    await shot(page, 'example-trip', info.project.name);
    await sheet.getByRole('button', { name: 'Use these stores' }).click();
    await expect(page).toHaveURL(/\/list$/);
    const list = (await readSession(page))?.shoppingList ?? [];
    expect(list.map((item) => item.name)).toEqual([
      'Items from Giftwala',
      'Items from Skin Ritual',
      'Items from Nike Store',
      'Visit: Spice Terrace Restaurant',
      'Visit: Game Zone Arcade',
    ]);
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    await page.getByRole('tab', { name: /Items from Nike Store/ }).click();
    const tiles = page.locator('article[data-product-id]');
    await expect(tiles.first()).toBeVisible();
    for (let n = 0; n < (await tiles.count()); n += 1) await expect(tiles.nth(n)).toContainText('Nike Store');
    await page.getByRole('tab', { name: /Visit: Game Zone Arcade/ }).click();
    await expect(page.getByRole('heading', { name: 'Nothing to choose here' })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Visit: Game Zone Arcade, chosen/ })).toBeVisible();
    expect(aiCalls).toBe(0);
  });

  test('the add-item pop-up adds a restaurant and the arcade as visits, and a store with products as "Items from"', async ({ page }, info) => {
    await openDescribe(page);
    // Turning the switch on opens the pop-up straight away.
    await page.getByText('Add items one by one instead').click();
    const sheet = page.getByRole('dialog', { name: 'Add an item' });
    await sheet.getByRole('button', { name: /^Restaurant/ }).click();
    await expect(sheet.getByRole('heading', { name: 'Which restaurant?' })).toBeVisible();
    await expect(sheet.getByRole('region', { name: 'Lower Ground Floor' })).toBeVisible();
    await shot(page, 'wizard-restaurant', info.project.name);
    await sheet.getByRole('button', { name: /^Spice Terrace Restaurant/ }).click();
    await expect(sheet.getByText('Visit: Spice Terrace Restaurant')).toBeVisible();
    await sheet.getByRole('button', { name: 'Add another item' }).click();
    await sheet.getByRole('button', { name: /^Pick a store/ }).click();
    await sheet.getByRole('button', { name: /^Game Zone Arcade/ }).click();
    await sheet.getByRole('button', { name: 'Add another item' }).click();
    await sheet.getByRole('button', { name: /^Pick a store/ }).click();
    await sheet.getByRole('button', { name: /^Nike Store/ }).click();
    await sheet.getByRole('button', { name: 'Done' }).click();
    const list = (await readSession(page))?.shoppingList ?? [];
    expect(list.map((item) => item.name)).toEqual(['Visit: Spice Terrace Restaurant', 'Visit: Game Zone Arcade', 'Items from Nike Store']);
  });

  test('Start point shows the AI note with its details', async ({ page }, info) => {
    await openDescribe(page);
    await page.getByRole('button', { name: 'Example trip: 5 stores' }).click();
    await page.getByRole('dialog', { name: 'Example trip' }).getByRole('button', { name: 'Use these stores' }).click();
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    const askFirst = page.getByRole('button', { name: 'Yes, continue' });
    if (await askFirst.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await askFirst.click();
    await expect(page).toHaveURL(/\/start$/);
    await expect(page.getByText(/It is used only when you type a sentence/)).toBeVisible();
    await page.getByRole('button', { name: 'More details' }).click();
    await expect(page.getByRole('dialog', { name: 'About the AI on this screen' })).toBeVisible();
    await shot(page, 'start-ai-note', info.project.name);
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a visit-only trip navigates, adds a chosen restaurant as the next stop, and the arcade ticks as Visited', async ({ page }, info) => {
    test.setTimeout(120_000);
    await openDescribe(page);
    await page.getByRole('button', { name: 'Example trip: 5 stores' }).click();
    const sheet = page.getByRole('dialog', { name: 'Example trip' });
    // Keep only the two visit-only places.
    for (const name of ['Giftwala', 'Skin Ritual', 'Nike Store', 'Spice Terrace Restaurant']) await sheet.getByText(name, { exact: true }).click();
    await sheet.getByRole('button', { name: 'Use these stores' }).click();
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await expect(page).toHaveURL(/\/start$/);
    await page.getByLabel('Describe where you are').fill("I'm in the basement near pillar B12");
    await page.getByRole('button', { name: 'Find me' }).click();
    await page.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page).toHaveURL(/\/planning$/);
    await openRoute(page);
    await openNavigation(page);
    await shot(page, 'navigation-chips', info.project.name);

    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('button', { name: /Add a facility stop/ }).click();
    const facility = page.getByRole('dialog', { name: 'Add a facility stop' });
    await facility.getByRole('button', { name: 'Restaurant' }).click();
    const options = facility.getByRole('group', { name: 'Restaurants, lowest floor first' }).getByRole('radio');
    await expect(options).toHaveCount(10);
    await facility.getByText(/^Spice Terrace Restaurant · Second Floor · adds about \d+ min$/).click();
    await shot(page, 'facility-restaurant', info.project.name);
    await facility.getByRole('button', { name: 'Add stop' }).click();
    await expect(page.getByText(/^Added Spice Terrace Restaurant as your next stop/)).toBeVisible();
    const nav = (await readSession(page))?.navigation;
    expect(nav?.order[0]).toBe('ST-SF-009');
    expect(nav?.facilityStopIds).toContain('ST-SF-009');
  });
});

test('the arcade store page ticks "Visited" and Done lists it under Visited', async ({ page }) => {
  test.setTimeout(150_000);
  await openDescribe(page);
  await page.getByRole('button', { name: 'Example trip: 5 stores' }).click();
  const sheet = page.getByRole('dialog', { name: 'Example trip' });
  await sheet.getByText(/^All \d stores$/).click();
  await sheet.getByText('Game Zone Arcade', { exact: true }).click();
  await sheet.getByRole('button', { name: 'Use these stores' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await page.getByLabel('Describe where you are').fill("I'm in the basement near pillar B12");
  await page.getByRole('button', { name: 'Find me' }).click();
  await page.getByRole('button', { name: 'Yes, this is me' }).click();
  await openRoute(page);
  await openNavigation(page);
  for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
  await expect(page).toHaveURL(/\/store\/ST-TF-010$/);
  await expect(heading(page)).toHaveText('Game Zone Arcade');
  await page.getByText('Visited: Game Zone Arcade').click();
  await page.getByRole('button', { name: 'Finish journey' }).click();
  await expect(page).toHaveURL(/\/done$/);
  await expect(page.getByRole('list', { name: 'Visited places' })).toContainText('Visit: Game Zone Arcade');
});
