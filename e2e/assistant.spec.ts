/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

const SESSION_KEY = 'mallwisp.session';
const DEMO_PROMPT =
  'I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000.';

// Every test fails on a console error, a page error or a failed response from the app itself. The AI function does
// not exist under `vite preview`, so the demo fallback is what these tests exercise (its 404 is expected and
// shows up as a generic "Failed to load resource" line). No live model is ever called.
const test = base.extend<{ watch: undefined }>({
  watch: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('response', (response) => {
        if (response.status() >= 400 && !response.url().includes('/.netlify/functions/')) {
          problems.push(` `);
        }
      });
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) <= 820;

async function readSession(page: Page): Promise<{ shoppingList: { name: string; budgetRupees?: number }[]; assistantDraft: string; completedSteps: string[] } | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as never);
  }, SESSION_KEY);
}

async function openAssistant(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await expect(heading(page)).toHaveText('What do you need today?');
}

async function demoToList(page: Page) {
  await openAssistant(page);
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await expect(heading(page)).toHaveText('Check your list');
}

/** Picks an item. On phones this opens the editor sheet; on desktop it fills the side card. */
async function pickItem(page: Page, name: string) {
  await page.getByRole('list', { name: 'Items' }).getByRole('button', { name: new RegExp(name) }).click();
  if (isPhone(page)) await expect(page.getByRole('dialog', { name: 'Edit item' })).toBeVisible();
}

async function closeSheetIfPhone(page: Page) {
  if (isPhone(page)) {
    await page.getByRole('dialog', { name: 'Edit item' }).getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('dialog', { name: 'Edit item' })).toBeHidden();
  }
}

test.describe('Screen 1: Welcome', () => {
  test('Start shopping opens an empty assistant', async ({ page }) => {
    await openAssistant(page);
    await expect(page.getByLabel('Your shopping list')).toHaveValue('');
    await expect(page.getByText('Start typing, or tap an example below.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Understand my list' })).toBeDisabled();
  });

  test('Try demo shopping list opens the assistant with the demo prompt', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Try demo shopping list' }).click();
    await expect(heading(page)).toHaveText('What do you need today?');
    await expect(page.getByLabel('Your shopping list')).toHaveValue(DEMO_PROMPT);
  });

  test('shows how it works, honesty labels and no horizontal scroll', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 2, name: 'How it works' })).toBeVisible();
    await expect(page.getByText('Tell Bix your list')).toBeVisible();
    await expect(page.getByText('Prototype data, not affiliated with any real mall or brand')).toBeVisible();
    const sizes = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(sizes.s).toBeLessThanOrEqual(sizes.c);
  });

  test('still works when the pictures fail to load', async ({ page }) => {
    await page.route('**/*.webp', (route) => route.abort());
    await page.goto('/');
    await expect(page.getByText('Some pictures did not load')).toBeVisible();
    await page.getByRole('button', { name: 'Start shopping' }).click();
    await expect(heading(page)).toHaveText('What do you need today?');
  });

  test('reduced motion stops the backdrop animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('svg[class*="bat"]')).toHaveCount(2);
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('svg[class*="bat"]')].map((el) => getComputedStyle(el).animationName),
    );
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((n) => n === 'none')).toBe(true);
  });
});

test.describe('Screen 2: Shopping assistant', () => {
  test('the demo prompt gives three items on the device, with no AI call and no questions (S12)', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Try demo shopping list' }).click();
    await page.getByRole('button', { name: 'Understand my list' }).click();
    await expect(heading(page)).toHaveText('Check your list');
    await expect(page.getByText('Using demo answers because AI is unavailable.')).toHaveCount(0);
    const list = page.getByRole('list', { name: 'Items' });
    await expect(list.getByRole('button')).toHaveCount(4); // three items and Add another item
    for (const name of ['Running shoes', 'Formal shirt', 'Birthday gift']) await expect(list).toContainText(name);
    await expect(list).toContainText('₹4,000');
    await expect(list).toContainText('Nike or Adidas');
    await expect(list).toContainText('₹2,000');
  });

  test('other text with no AI keeps the text, explains and offers the next actions; the text survives a reload', async ({ page }) => {
    await openAssistant(page);
    const box = page.getByLabel('Your shopping list');
    await box.fill('two blue umbrellas under 900 rupees');
    await page.getByRole('button', { name: 'Understand my list' }).click();
    await expect(page.getByRole('alert')).toContainText('Your text is safe');
    await expect(box).toHaveValue('two blue umbrellas under 900 rupees');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use demo list' })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Your shopping list')).toHaveValue('two blue umbrellas under 900 rupees');
    expect((await readSession(page))?.assistantDraft).toBe('two blue umbrellas under 900 rupees');
  });

  test('example chips fill the text box', async ({ page }) => {
    await openAssistant(page);
    await page.getByRole('button', { name: 'Idol and kurta' }).click();
    await expect(page.getByLabel('Your shopping list')).toHaveValue('A brass Ganesha idol under ₹3,000 and a cotton kurta.');
  });

  test('manual entry adds items to the list with validation', async ({ page }) => {
    await openAssistant(page);
    await page.getByText('Add items one by one instead').click();
    await expect(page.getByRole('switch', { name: 'Add items one by one instead' })).toBeChecked();
    // S12: the step-by-step pop-up opens straight away: what, which kind, brands, budget.
    const sheet = page.getByRole('dialog', { name: 'Add an item' });
    await sheet.getByRole('button', { name: /^Footwear/ }).click();
    await sheet.getByRole('button', { name: /^Running shoes/ }).click();
    await sheet.getByText('Nike', { exact: true }).click();
    await sheet.getByRole('button', { name: 'Next' }).click();
    await sheet.getByRole('button', { name: /^Any price/ }).click();
    await expect(sheet).toContainText('Added to your list');
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('On your list: Running shoes')).toBeVisible();
    await page.getByRole('button', { name: 'Continue to my list' }).click();
    await expect(heading(page)).toHaveText('Check your list');
    await expect(page.getByRole('list', { name: 'Items' })).toContainText('Running shoes');
    await expect(page.getByRole('list', { name: 'Items' })).toContainText('Nike');
  });

  test('has no horizontal scroll', async ({ page }) => {
    await openAssistant(page);
    const sizes = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(sizes.s).toBeLessThanOrEqual(sizes.c);
  });
});

test.describe('Screen 3: Editable list', () => {
  test('Use demo list opens three items and confirming opens discovery', async ({ page }) => {
    await demoToList(page);
    await expect(page.getByText('3 items · You can change these later')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    expect((await readSession(page))?.completedSteps).toContain('list');
  });

  test('an invalid budget blocks Confirm until it is fixed, then the new budget is saved', async ({ page }) => {
    await demoToList(page);
    await pickItem(page, 'Running shoes');
    const budget = page.getByLabel('Budget (₹)');
    await budget.fill('four k');
    await expect(page.getByText('Enter a number, like 4,000')).toBeVisible();
    if (isPhone(page)) {
      // Done is blocked while the text is invalid.
      await page.getByRole('button', { name: 'Done' }).click({ force: true });
      await expect(page.getByRole('dialog', { name: 'Edit item' })).toBeVisible();
    } else {
      await expect(page.getByText('Fix the budget or name to continue')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Confirm and continue' })).toHaveAttribute('aria-disabled', 'true');
      await page.getByRole('button', { name: 'Confirm and continue' }).click({ force: true });
      await expect(page).toHaveURL(/\/list$/);
    }
    await budget.fill('5,000');
    await closeSheetIfPhone(page);
    await expect(page.getByRole('button', { name: 'Confirm and continue' })).not.toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByRole('list', { name: 'Items' })).toContainText('₹5,000');
    expect((await readSession(page))?.shoppingList[0]?.budgetRupees).toBe(5000);
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await expect(page).toHaveURL(/\/discover$/);
  });

  test('edits and the list survive a reload', async ({ page }) => {
    await demoToList(page);
    await pickItem(page, 'Formal shirt');
    await page.getByLabel('Item name').fill('Linen shirt');
    await closeSheetIfPhone(page);
    await page.reload();
    await expect(page.getByRole('list', { name: 'Items' })).toContainText('Linen shirt');
    await expect(page.getByRole('list', { name: 'Items' })).not.toContainText('Formal shirt');
  });

  test('an empty name shows an error and is not saved', async ({ page }) => {
    await demoToList(page);
    await pickItem(page, 'Birthday gift');
    await page.getByLabel('Item name').fill('');
    await expect(page.getByText('Enter an item name')).toBeVisible();
    expect((await readSession(page))?.shoppingList[2]?.name).toBe('Birthday gift');
  });

  test('editing after confirming un-confirms: discovery is no longer reachable', async ({ page }) => {
    await demoToList(page);
    await page.getByRole('button', { name: 'Confirm and continue' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    await page.goto('/list');
    await pickItem(page, 'Running shoes');
    await page.getByLabel('Item name').fill('Trail shoes');
    await closeSheetIfPhone(page);
    expect((await readSession(page))?.completedSteps).not.toContain('list');
    await page.goto('/discover');
    await expect(page).toHaveURL(/\/list$/);
  });

  test('removing every item shows the empty state and blocks Confirm', async ({ page }) => {
    await demoToList(page);
    for (let i = 0; i < 3; i += 1) {
      await page.getByRole('list', { name: 'Items' }).getByRole('button').first().click();
      await page.getByRole('button', { name: 'Remove' }).click();
    }
    await expect(page.getByText('Your list is empty')).toBeVisible();
    await expect(page.getByText('Add an item to continue')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm and continue' })).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: 'Add an item' }).click();
    const sheet = page.getByRole('dialog', { name: 'Add an item' });
    await sheet.getByRole('button', { name: /^Gifts/ }).click();
    await sheet.getByRole('button', { name: 'Any brand' }).click();
    await sheet.getByRole('button', { name: /^Any price/ }).click();
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('list', { name: 'Items' })).toContainText('Birthday');
  });

  test('Back returns to the assistant with the text kept', async ({ page }) => {
    await openAssistant(page);
    await page.getByLabel('Your shopping list').fill('socks');
    await page.getByRole('button', { name: 'Use demo list' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(heading(page)).toHaveText('What do you need today?');
    await expect(page.getByLabel('Your shopping list')).toHaveValue('socks');
  });

  test('the list is not reachable before the assistant is done', async ({ page }) => {
    await page.goto('/list');
    await expect(page).toHaveURL(/\/$/);
  });

  test('has no horizontal scroll and the action bar stays reachable', async ({ page }) => {
    await demoToList(page);
    const sizes = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(sizes.s).toBeLessThanOrEqual(sizes.c);
    await expect(page.getByRole('button', { name: 'Confirm and continue' })).toBeInViewport();
  });
});
