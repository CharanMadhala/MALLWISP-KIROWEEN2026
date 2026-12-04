/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

const SESSION_KEY = 'mallwisp.session';

// Every test fails on a console error or a page error, except the expected failed AI request.
const test = base.extend<{ watch: undefined }>({
  watch: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && !message.text().includes('Failed to load resource')) problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(error.message));
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Welcome, demo list, one chosen product, Continue: lands on Screen 7. */
async function openStart(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await page.locator('article[data-product-id]').first().getByRole('button', { name: /^Choose / }).click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  // S12: items without a store ask first; these flows mean to continue.
  const continueAnyway = page.getByRole('button', { name: 'Yes, continue' });
  if (await continueAnyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await continueAnyway.click();
  await expect(page).toHaveURL(/\/start$/);
  await expect(heading(page)).toHaveText('Where are you in the mall right now?');
  await expect(page.getByLabel('Describe where you are')).toBeVisible();
}

async function find(page: Page, text: string) {
  await page.getByLabel('Describe where you are').fill(text);
  await page.getByRole('button', { name: 'Find me' }).click();
}

async function readStart(page: Page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as { start: { nodeId: string; label: string; floor: string } | null; completedSteps: string[] });
  }, SESSION_KEY);
}

test.describe('Screen 7 start location', () => {
  test('pressing a selected example chip again clears the text and the result (S12)', async ({ page }) => {
    await openStart(page);
    const chip = page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: "I'm in the basement near pillar B12" });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Describe where you are')).toHaveValue("I'm in the basement near pillar B12");
    await page.getByRole('button', { name: 'Find me' }).click();
    await expect(page.getByRole('heading', { name: /Pillar B12/ })).toBeVisible();
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByLabel('Describe where you are')).toHaveValue('');
    await expect(page.getByRole('heading', { name: /Pillar B12/ })).toHaveCount(0);
  });

  test('a pillar resolves without the assistant, is confirmed and stored (9.1)', async ({ page }) => {
    let aiCalls = 0;
    await page.route('**/.netlify/functions/location', (route) => {
      aiCalls += 1;
      return route.abort();
    });
    await openStart(page);
    await find(page, "I'm in the basement near pillar B12");
    await expect(page.getByText('Exact match')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Pillar B12/ })).toBeVisible();
    // Nothing is stored until the shopper confirms.
    expect((await readStart(page))?.start).toBeNull();
    await page.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page).toHaveURL(/\/planning$/);
    const session = await readStart(page);
    expect(session?.start).toMatchObject({ floor: 'LGF', label: expect.stringContaining('Pillar B12') });
    expect(session?.start?.nodeId).toMatch(/^LGF-N\d+$/);
    expect(session?.completedSteps).toContain('start');
    expect(aiCalls).toBe(0);
  });

  test('"Not right" returns to the prompt and keeps the text', async ({ page }) => {
    await openStart(page);
    await find(page, 'pillar B12 basement');
    await page.getByRole('button', { name: 'Not right' }).click();
    await expect(page.getByRole('button', { name: 'Yes, this is me' })).toHaveCount(0);
    await expect(page.getByLabel('Describe where you are')).toHaveValue('pillar B12 basement');
  });

  test('an ambiguous lift shows radio candidates and asks which one (9.2)', async ({ page }) => {
    await openStart(page);
    await find(page, 'I am near the lift');
    const group = page.getByRole('group', { name: /Which lift/ });
    await expect(group).toBeVisible();
    const radios = group.getByRole('radio');
    expect(await radios.count()).toBeGreaterThan(1);
    await radios.nth(1).check();
    await page.getByRole('button', { name: 'Use this place' }).click();
    await expect(page.getByRole('button', { name: 'Yes, this is me' })).toBeVisible();
  });

  test('when the assistant is unavailable the text is kept and the landmark list works', async ({ page }) => {
    await page.route('**/.netlify/functions/location', (route) => route.fulfill({ status: 503, contentType: 'text/plain', body: 'down' }));
    await openStart(page);
    await find(page, 'Voltline Digitl');
    await expect(page.getByText('The assistant is unavailable', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Describe where you are')).toHaveValue('Voltline Digitl');
    await expect(page.getByRole('heading', { name: 'Choose a nearby landmark' })).toBeVisible();
    await page.getByRole('tab', { name: 'Lower Ground' }).click();
    await page.getByRole('group', { name: /Places on/ }).getByRole('radio', { name: /Voltline Digital/ }).check();
    await expect(page.getByRole('button', { name: 'Yes, this is me' })).toBeVisible();
    await page.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page).toHaveURL(/\/planning$/);
  });

  test('text that matches nothing asks for more detail and opens the list; fire exits are never listed', async ({ page }) => {
    await openStart(page);
    await find(page, 'zzzz qqqq');
    await expect(page.getByText("I couldn't match that to a place")).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Choose a nearby landmark' })).toBeVisible();
    await expect(page.getByRole('radio', { name: /fire/i })).toHaveCount(0);
  });

  test('tapping the map snaps to a walkable point and asks for confirmation', async ({ page }) => {
    await openStart(page);
    await page.getByRole('button', { name: 'Tap the map' }).click();
    const wrap = page.locator('[data-renderer]');
    test.skip((await wrap.getAttribute('data-renderer')) !== 'webgl', 'The 3D map is not available in this browser.');
    await expect(wrap).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });
    // The scene is a 3D view, so try a few spots until one is close enough to a walkable point.
    const box = await page.locator('canvas').boundingBox();
    expect(box).not.toBeNull();
    const confirm = page.getByRole('button', { name: 'Yes, this is me' });
    for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.62], [0.4, 0.55], [0.6, 0.55], [0.5, 0.4], [0.3, 0.6], [0.7, 0.6]] as const) {
      if (await confirm.isVisible()) break;
      await page.locator('canvas').click({ position: { x: (box?.width ?? 0) * fx, y: (box?.height ?? 0) * fy } });
      await page.waitForTimeout(150);
    }
    await expect(confirm).toBeVisible();
    await expect(page.getByRole('heading', { name: /A spot/ })).toBeVisible();
  });

  test('planning and route need a confirmed start (9.6)', async ({ page }) => {
    await openStart(page);
    await page.goto('/planning');
    await expect(page).not.toHaveURL(/\/planning$/);
    await page.goto('/route');
    await expect(page).not.toHaveURL(/\/route$/);
  });

  test('has no QR, camera or microphone control', async ({ page }) => {
    await openStart(page);
    await expect(page.getByText(/\bQR\b|camera|microphone/i)).toHaveCount(0);
  });
});
