/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import { advance, openRoute, reachPlanning, startButton } from './trip-support';

const SESSION_KEY = 'mallwisp.session';
const STEPS = ['welcome', 'assistant', 'list', 'discover', 'start', 'planning', 'route', 'navigate', 'done'];
const NOTICE = 'We could not restore your saved session, so we started a new one.';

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

/** Opens the app, writes a session for the first `count` steps, then opens `path`. */
async function openWithProgress(page: Page, count: number, path: string, extra: object = {}) {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => {
      localStorage.setItem(key, value);
    },
    [
      SESSION_KEY,
      JSON.stringify({
        schemaVersion: 7,
        completedSteps: STEPS.slice(0, count),
        selectedStoreId: null,
        paused: false,
        shoppingList: [],
        assistantDraft: '',
        chosenProducts: {},
        start: null,
        preference: 'escalator',
        manualOrder: null,
        removedStoreIds: [],
        navigation: null,
        ...extra,
      }),
    ] as const,
  );
  await page.goto(path);
}

async function readSession(page: Page): Promise<unknown> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  }, SESSION_KEY);
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('a deep link to /route redirects to / and shows the welcome screen', async ({ page }) => {
  await page.goto('/route');
  await expect(page).toHaveURL(/\/$/);
  await expect(heading(page)).toContainText('Your personal mall guide');
});

test('a deep link redirects with replace, so Back does not return to the blocked URL', async ({ page }) => {
  await page.goto('/');
  await page.goto('/route');
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test('the journey runs from / to /done through the real screens and Start a new list resets it', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await expect(page).toHaveURL(/\/assistant$/);
  await expect(heading(page)).toHaveText('What do you need today?');
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await expect(page).toHaveURL(/\/list$/);
  await expect(heading(page)).toHaveText('Check your list');
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await expect(heading(page)).toHaveText('Matches for your list');
  // Nothing is routed until a product is chosen.
  await page.getByRole('button', { name: /^Choose /i }).first().click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  // S12: items without a store ask first; these flows mean to continue.
  const continueAnyway = page.getByRole('button', { name: 'Yes, continue' });
  if (await continueAnyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await continueAnyway.click();
  await expect(page).toHaveURL(/\/start$/);
  await expect(heading(page)).toHaveText('Where are you in the mall right now?');
  await page.getByLabel('Describe where you are').fill("I'm in the basement near pillar B12");
  await page.getByRole('button', { name: 'Find me' }).click();
  await page.getByRole('button', { name: 'Yes, this is me' }).click();
  await expect(page).toHaveURL(/\/planning$/);
  await page.getByRole('button', { name: 'Skip animation' }).click();
  await expect(heading(page)).toHaveText('Your route is ready');
  await page.getByRole('button', { name: 'See my route' }).click();
  await expect(page).toHaveURL(/\/route$/);
  await expect(heading(page)).toHaveText('Your shopping route');
  await startButton(page).click();
  await expect(page).toHaveURL(/\/navigate$/);
  await expect(heading(page)).toHaveText('Navigation');
  await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 15_000 });
  // Walk to the end: store checklists open on their own address, and Finish journey opens /done.
  let sawStore = false;
  for (let guard = 0; guard < 600; guard += 1) {
    if (/\/store\//.test(page.url())) {
      sawStore = true;
      await expect(heading(page)).not.toHaveText('Navigation');
    }
    if (!(await advance(page))) break;
  }
  expect(sawStore).toBe(true);
  await expect(page).toHaveURL(/\/done$/);
  // Moving forward from the store screen never asks to pause.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The done screen loads on demand (S12) and marks its step once it has rendered.
  await expect(heading(page)).toContainText(/done|there/);
  expect(await readSession(page)).toMatchObject({
    schemaVersion: 7,
    completedSteps: STEPS,
    paused: false,
    assistantDraft: '',
  });

  await page.getByRole('button', { name: 'Start a new list' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(heading(page)).toContainText('Your personal mall guide');
  expect(await readSession(page)).toBeNull();
});

test('refresh on /list stays on /list', async ({ page }) => {
  await openWithProgress(page, 2, '/list');
  await expect(heading(page)).toHaveText('Check your list');
  await page.reload();
  await expect(page).toHaveURL(/\/list$/);
  await expect(heading(page)).toHaveText('Check your list');
});

test('a corrupted saved session shows the notice, starts fresh and removes the data', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => {
    localStorage.setItem(key, '{"schemaVersion":1,"completedSteps":["route"]');
  }, SESSION_KEY);
  await page.goto('/list');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(NOTICE)).toBeVisible();
  expect(await readSession(page)).toBeNull();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByText(NOTICE)).toHaveCount(0);
});

test('a session with the wrong schema version is discarded with the notice', async ({ page }) => {
  await openWithProgress(page, 2, '/', { schemaVersion: 1 });
  await expect(page.getByText(NOTICE)).toBeVisible();
});

test('a saved session with steps out of order is discarded with the notice', async ({ page }) => {
  await openWithProgress(page, 0, '/', { completedSteps: ['route'] });
  await expect(page.getByText(NOTICE)).toBeVisible();
  expect(await readSession(page)).toBeNull();
  await page.goto('/route');
  await expect(page).toHaveURL(/\/$/);
});

test.describe('Start over', () => {
  test('Cancel and Esc change nothing and return focus to the Start over button', async ({ page }) => {
    await openWithProgress(page, 2, '/list');
    const startOver = page.locator('header').getByRole('button', { name: 'Start over' });
    const dialog = page.getByRole('dialog', { name: 'Start over?' });

    await startOver.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('This clears your list and journey on this device.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(startOver).toBeFocused();
    await expect(page).toHaveURL(/\/list$/);

    await startOver.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(startOver).toBeFocused();
    await expect(page).toHaveURL(/\/list$/);
    expect(await readSession(page)).toMatchObject({ completedSteps: ['welcome', 'assistant'] });
  });

  test('Confirm clears the session and opens /', async ({ page }) => {
    await openWithProgress(page, 3, '/discover');
    await page.locator('header').getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('dialog', { name: 'Start over?' }).getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(heading(page)).toContainText('Your personal mall guide');
    expect(await readSession(page)).toBeNull();
    await page.goto('/list');
    await expect(page).toHaveURL(/\/$/);
  });

  test('Confirm from the navigation group does not ask to pause', async ({ page }) => {
    await openWithProgress(page, 7, '/navigate');
    await page.locator('header').getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('dialog', { name: 'Start over?' }).getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('leaving navigation', () => {
  test('Back from /navigate asks to pause: Stay keeps the page, Pause continues', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/navigate$/);

    const dialog = page.getByRole('dialog', { name: 'Pause your journey?' });
    await page.goBack();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('You can come back and resume where you left off.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Stay' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(heading(page)).toHaveText('Navigation');
    expect(await readSession(page)).toMatchObject({ paused: false });

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Pause' }).click();
    await expect(page).toHaveURL(/\/route$/);
    await expect(heading(page)).toHaveText('Your shopping route');
    expect(await readSession(page)).toMatchObject({ paused: true });
  });

  test('the brand link asks to pause and Stay cancels it', async ({ page }) => {
    await openWithProgress(page, 8, '/navigate');
    await page.getByRole('link', { name: 'MallWisp home' }).click();
    const dialog = page.getByRole('dialog', { name: 'Pause your journey?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Stay' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
  });

  test('moving forward from /store/:id to /done never asks to pause', async ({ page }) => {
    const reached = {
      anchorNodeId: 'LGF-N075',
      order: [],
      confirmedCheckpoints: 0,
      instructionsDone: 0,
      reachedStopIds: ['ST-FF-001'],
      skippedStopIds: [],
      facilityStopIds: [],
      arrivedStopId: 'ST-FF-001',
      purchasedItemIds: [],
      purchasedAt: {},
      doneStoreIds: [],
      walkedM: 0,
      walkedMs: 0,
      exiting: false,
    };
    await openWithProgress(page, 8, '/store/ST-FF-001', { navigation: reached });
    await page.getByRole('button', { name: 'Finish journey' }).click();
    await expect(page).toHaveURL(/\/done$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('an unreached store address returns to navigation, and /done without progress goes to the route', async ({ page }) => {
    await openWithProgress(page, 8, '/store/ST-FF-001');
    await expect(page).toHaveURL(/\/navigate$/);
    await openWithProgress(page, 9, '/done');
    await expect(page).toHaveURL(/\/route$/);
  });
});

test('a completed step in the header is a link that opens its route without a reload', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 901, 'The progress list is replaced by compact text on narrow screens.');
  await openWithProgress(page, 3, '/discover');
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = 'same page';
  });
  const progress = page.getByRole('list', { name: 'Journey progress' });
  const describe = progress.getByRole('link', { name: 'Describe' });
  await expect(describe).toHaveAttribute('href', '/assistant');
  await expect(progress.getByRole('link', { name: 'Discover' })).toHaveCount(0);
  await describe.click();
  await expect(page).toHaveURL(/\/assistant$/);
  await expect(heading(page)).toHaveText('What do you need today?');
  expect(await page.evaluate(() => (window as unknown as { marker?: string }).marker)).toBe('same page');
});

test('the brand link opens / without clearing the session or reloading', async ({ page }) => {
  await openWithProgress(page, 3, '/discover');
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = 'same page';
  });
  await page.getByRole('link', { name: 'MallWisp home' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => (window as unknown as { marker?: string }).marker)).toBe('same page');
  expect(await readSession(page)).toMatchObject({ completedSteps: ['welcome', 'assistant', 'list'] });
});

test('an unknown URL and an invalid store id show the not-found page with a link home', async ({ page }) => {
  await page.goto('/nowhere');
  await expect(heading(page)).toHaveText('Page not found');
  await expect(page).toHaveTitle('Page not found - MallWisp');
  await page.getByRole('link', { name: 'Back to the start' }).click();
  await expect(page).toHaveURL(/\/$/);

  await openWithProgress(page, 7, '/store/bad%20id!');
  await expect(heading(page)).toHaveText('Page not found');
});

test('the document title and focus follow each route change', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Welcome - MallWisp');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await expect(page).toHaveTitle('Shopping assistant - MallWisp');
  await expect(heading(page)).toBeFocused();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await expect(page).toHaveTitle('Your list - MallWisp');
  await expect(heading(page)).toBeFocused();
});

test('there is no horizontal scroll and the Start over dialog fits the viewport', async ({ page }) => {
  await openWithProgress(page, 2, '/list');
  await page.locator('header').getByRole('button', { name: 'Start over' }).click();
  const dialog = page.getByRole('dialog', { name: 'Start over?' });
  await expect(dialog).toBeVisible();
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box?.width ?? 0).toBeGreaterThan(0);
  expect((box?.x ?? -1) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
  for (const name of ['Cancel', 'Start over']) {
    const button = await dialog.getByRole('button', { name }).boundingBox();
    expect(button?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});
