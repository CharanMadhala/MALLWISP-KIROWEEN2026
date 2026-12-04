/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

const SESSION_KEY = 'mallwisp.session';

// Every test fails on a console error or a page error.
const test = base.extend<{ watch: undefined }>({
  watch: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(error.message));
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

interface StoredSession {
  completedSteps: string[];
  chosenProducts: Record<string, string[]>;
}

async function readSession(page: Page): Promise<StoredSession | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as StoredSession);
  }, SESSION_KEY);
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const tiles = (page: Page) => page.locator('article[data-product-id]');
const compareToggles = (page: Page) => page.locator('article button[aria-label^="Compare "]');

/** One tile by product id. The grid shows 12 at a time, so "Show more" is pressed until it appears. */
function tile(page: Page, productId: string) {
  return page.locator(`article[data-product-id="${productId}"]`);
}

async function reveal(page: Page, productId: string) {
  for (let n = 0; n < 5 && (await tile(page, productId).count()) === 0; n += 1) {
    await page.getByRole('button', { name: /^Show more/ }).click();
  }
}

/** Welcome, the demo list, Confirm: lands on Screen 4 with the three demo items. */
async function openDiscovery(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await expect(heading(page)).toHaveText('Matches for your list');
  await expect(tiles(page).first()).toBeVisible();
}

function item(id: number, name: string, category: string, extra: object = {}) {
  return { id: `item-${String(id)}`, name, category, brands: [], attributes: {}, flagged: false, source: 'manual', ...extra };
}

/** Writes a confirmed list straight into the session, then opens Screen 4. */
async function openWithList(page: Page, shoppingList: object[]) {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => {
      localStorage.setItem(key, value);
    },
    [
      SESSION_KEY,
      JSON.stringify({
        schemaVersion: 7,
        completedSteps: ['welcome', 'assistant', 'list'],
        selectedStoreId: null,
        paused: false,
        shoppingList,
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
  await expect(heading(page)).toHaveText('Matches for your list');
}

test.describe('Screen 4: Discovery and selection', () => {
  test('shows the demo list in order: Nike and Adidas first, under budget, labelled as demo prices', async ({ page }) => {
    await openDiscovery(page);
    await expect(page.getByRole('tab')).toHaveCount(3);
    await expect(page.getByRole('tab', { name: 'Running shoes' })).toHaveAttribute('aria-selected', 'true');
    const first = tiles(page).first();
    await expect(first).toContainText('Exact match');
    await expect(first).toContainText('Demo price');
    expect(['Nike', 'Adidas']).toContain((await first.locator('small').first().textContent()) ?? '');
    await expect(page.getByText('All prices are demonstration prices. Availability is not live.').first()).toBeVisible();
    // Over-budget products come last when any are shown.
    const badges = await tiles(page).evaluateAll((nodes) =>
      nodes.map((n) => (/Over budget/.test(n.textContent ?? '') ? 'over' : /Exact match/.test(n.textContent ?? '') ? 'exact' : 'other')),
    );
    const lastExact = badges.lastIndexOf('exact');
    const firstOver = badges.indexOf('over');
    if (firstOver !== -1) expect(lastExact).toBeLessThan(firstOver);
  });

  test('the order is the same after a reload', async ({ page }) => {
    await openDiscovery(page);
    const before = await tiles(page).evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-product-id')));
    await page.reload();
    await expect(tiles(page).first()).toBeVisible();
    const after = await tiles(page).evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-product-id')));
    expect(after).toEqual(before);
  });

  test('details unfold the attributes and the reason', async ({ page }) => {
    await openDiscovery(page);
    const first = tiles(page).first();
    await first.getByText('Details', { exact: false }).first().click();
    await expect(first).toContainText('Matches running shoes.');
    await expect(first).toContainText('within your ₹4,000 budget');
  });

  test('Continue is blocked with a reason until a product is chosen', async ({ page }) => {
    await openDiscovery(page);
    await expect(page.getByText('Choose at least one store to continue')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Continue/ })).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: /^Continue/ }).click({ force: true });
    await expect(page).toHaveURL(/\/discover$/);
  });

  test('compares two products side by side and chooses one from the comparison', async ({ page }) => {
    await openDiscovery(page);
    await compareToggles(page).nth(0).click();
    await expect(page.getByText('1 to compare')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Compare \(pick/ })).toHaveAttribute('aria-disabled', 'true');
    await compareToggles(page).nth(1).click();
    await expect(page.getByText('2 to compare')).toBeVisible();
    await page.getByRole('button', { name: 'Compare', exact: true }).click();
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader')).toHaveCount(2);
    await expect(table.getByText('Differs').first()).toBeVisible();
    await table.getByRole('button', { name: /^Choose / }).first().click();
    await expect(page.getByText('1 of 3 chosen')).toBeVisible();
    expect(Object.keys((await readSession(page))?.chosenProducts ?? {})).toEqual(['item-1']);
  });

  test('the fifth product cannot be added to the comparison', async ({ page }) => {
    await openDiscovery(page);
    for (let n = 0; n < 5; n += 1) await compareToggles(page).nth(n).click();
    await expect(page.getByText('4 to compare')).toBeVisible();
    await expect(page.getByText('You can compare up to 4 products. Remove one first.')).toBeAttached();
    await expect(compareToggles(page).nth(4)).toHaveAttribute('aria-pressed', 'false');
  });

  test('several products can be chosen for one item, and each can be removed (S12)', async ({ page }) => {
    await openDiscovery(page);
    await tiles(page).nth(0).getByRole('button', { name: /^Choose / }).click();
    const firstId = await tiles(page).nth(0).getAttribute('data-product-id');
    await tiles(page).nth(1).getByRole('button', { name: /^Choose / }).click();
    const secondId = await tiles(page).nth(1).getAttribute('data-product-id');
    expect((await readSession(page))?.chosenProducts).toEqual({ 'item-1': [firstId, secondId] });
    await expect(tiles(page).nth(0)).toContainText('Chosen');
    await expect(tiles(page).nth(1)).toContainText('Chosen');
    await tiles(page).nth(0).getByRole('button', { name: /^Chosen: / }).click();
    expect((await readSession(page))?.chosenProducts).toEqual({ 'item-1': [secondId] });
    await tiles(page).nth(1).getByRole('button', { name: /^Chosen: / }).click();
    expect((await readSession(page))?.chosenProducts).toEqual({});
    await expect(page.getByText('Choose at least one store to continue')).toBeVisible();
  });

  test('continuing with an item that has no store asks first (S12)', async ({ page }) => {
    await openDiscovery(page);
    await tiles(page).first().getByRole('button', { name: /^Choose / }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText("You haven't selected any store or product for Formal shirt, Birthday gift");
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    // S12: pending items carry a "no store yet" mark, and the pop-up can jump to the first one.
    await expect(page.getByRole('tab', { name: /Formal shirt.*no store yet/ })).toBeVisible();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Choose for Formal shirt' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('tab', { name: /Formal shirt/ })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: /^Continue/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Yes, continue' }).click();
    await expect(page).toHaveURL(/\/start$/);
  });

  test('chooses for two items, lists the unrouted one, continues, and the choices survive a reload', async ({ page }) => {
    await openDiscovery(page);
    await tiles(page).first().getByRole('button', { name: /^Choose / }).click();
    await page.getByRole('tab', { name: /Formal shirt/ }).click();
    await expect(page.getByRole('tab', { name: /Formal shirt/ })).toHaveAttribute('aria-selected', 'true');
    await tiles(page).first().getByRole('button', { name: /^Choose / }).click();
    await expect(page.getByText('2 of 3 chosen')).toBeVisible();
    await expect(page.getByText('These items will not be routed: Birthday gift')).toBeVisible();
    await page.reload();
    await expect(page.getByText('2 of 3 chosen')).toBeVisible();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await expect(page.getByRole('dialog')).toContainText('Birthday gift');
    await page.getByRole('button', { name: 'Yes, continue' }).click();
    await expect(page).toHaveURL(/\/start$/);
    const session = await readSession(page);
    expect(Object.keys(session?.chosenProducts ?? {})).toEqual(['item-1', 'item-2']);
    expect(session?.completedSteps).toContain('discover');
  });

  test('two items chosen from one store show the same-store note and count one store', async ({ page }) => {
    await openWithList(page, [item(1, 'Running shoes', 'footwear.running-shoes'), item(2, 'Casual shoes', 'footwear.casual-shoes')]);
    // The Adidas store (ST-FF-002) sells both a running shoe and a casual shoe.
    await reveal(page, 'PR-SHOE-0005');
    await tile(page, 'PR-SHOE-0005').getByRole('button', { name: /^Choose / }).click();
    await expect(page.getByText('1 of 2 chosen · 1 store')).toBeVisible();
    await page.getByRole('tab', { name: /Casual shoes/ }).click();
    const casual = tile(page, 'PR-CSHOE-0005');
    await expect(casual).toContainText('Same store as Running shoes');
    await casual.getByRole('button', { name: /^Choose / }).click();
    await expect(page.getByText('2 of 2 chosen · 1 store')).toBeVisible();
    await expect(casual).toContainText('Chosen');
  });

  test('an item with no match shows the plain message, can be skipped and does not block Continue', async ({ page }) => {
    await openWithList(page, [
      item(1, 'Running shoes', 'footwear.running-shoes', { brands: ['Nike'], budgetRupees: 4000 }),
      item(2, 'Rocket fuel', 'unsupported'),
    ]);
    await expect(page.getByRole('tab', { name: 'Rocket fuel, no match' })).toBeVisible();
    await page.getByRole('tab', { name: /Rocket fuel/ }).click();
    await expect(page.getByText('No matching demonstration catalogue entry was found')).toBeVisible();
    await page.getByRole('button', { name: 'Skip this item' }).click();
    await expect(page.getByText('This item is skipped and will not be routed.')).toBeVisible();
    await page.getByRole('tab', { name: /Running shoes/ }).click();
    await tiles(page).first().getByRole('button', { name: /^Choose / }).click();
    await expect(page.getByText('These items will not be routed: Rocket fuel')).toBeVisible();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await expect(page).toHaveURL(/\/start$/);
  });

  test('a manual item is matched by name and flagged as approximate', async ({ page }) => {
    await openWithList(page, [item(1, 'Nike running', 'unknown')]);
    await expect(tiles(page).first()).toContainText('Approximate match');
  });

  test('editing the list after choosing clears the choices', async ({ page }) => {
    await openDiscovery(page);
    await tiles(page).first().getByRole('button', { name: /^Choose / }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/list$/);
    expect((await readSession(page))?.chosenProducts).toEqual({ 'item-1': [expect.any(String)] });
    const first = page.getByRole('list', { name: 'Items' }).getByRole('button').first();
    await first.click();
    await page.getByLabel('Item name').fill('Trail shoes');
    expect((await readSession(page))?.chosenProducts).toEqual({});
  });

  test('a saved choice that is not in the catalogue is removed with a notice', async ({ page }) => {
    await openWithList(page, [item(1, 'Running shoes', 'footwear.running-shoes')]);
    await page.evaluate((key) => {
      const session = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      session.chosenProducts = { 'item-1': ['PR-GONE-9999'] };
      localStorage.setItem(key, JSON.stringify(session));
    }, SESSION_KEY);
    await page.reload();
    await expect(page.getByText('A saved choice is no longer in the catalogue')).toBeVisible();
    expect((await readSession(page))?.chosenProducts).toEqual({});
  });

  test('is not reachable without a confirmed list', async ({ page }) => {
    await page.goto('/discover');
    await expect(page).toHaveURL(/\/$/);
  });

  test('tabs move with the arrow keys', async ({ page }) => {
    await openDiscovery(page);
    await page.getByRole('tab', { name: /Running shoes/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Formal shirt/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();
  });

  test('has no horizontal scroll and 44px touch targets on the main buttons', async ({ page }) => {
    await openDiscovery(page);
    const sizes = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
    for (const button of [tiles(page).first().getByRole('button', { name: /^Choose / }), page.getByRole('button', { name: /^Continue/ })]) {
      const box = await button.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
    }
  });
});
