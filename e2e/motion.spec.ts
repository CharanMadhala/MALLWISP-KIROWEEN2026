/// <reference lib="dom" />
import type { Page } from '@playwright/test';
import { advance, expect, heading, onStoreScreen, reachCheckpoint, reachNavigation, reachPlanning, readSession, SESSION_KEY, test } from './trip-support';

/** Animations that are still playing. Finished and idle ones do not count. */
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length);

const pointerEvents = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((element) => getComputedStyle(element).pointerEvents);

/** Walks until the floor-change question opens, and returns with it open. */
async function reachFloorQuestion(page: Page) {
  const floor = page.getByRole('dialog', { name: /Are you on/ });
  for (let n = 0; n < 80; n += 1) {
    if (onStoreScreen(page) || (await page.getByRole('button', { name: 'Next stop' }).isVisible())) {
      await advance(page);
      continue;
    }
    await page.getByRole('button', { name: "I've reached the checkpoint" }).click();
    if (await floor.isVisible().catch(() => false)) return floor;
    await page.waitForTimeout(50);
  }
  throw new Error('No floor change on the route.');
}

async function reachFirstStore(page: Page) {
  await reachNavigation(page);
  for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
  await expect(page).toHaveURL(/\/store\/[^/]+$/);
}

async function openDone(page: Page) {
  await reachNavigation(page);
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedSteps: string[]; navigation: { order: string[] } & Record<string, unknown> };
    session.completedSteps = [...session.completedSteps, 'navigate'];
    session.navigation = { ...session.navigation, reachedStopIds: session.navigation.order, order: [], arrivedStopId: null };
    localStorage.setItem(key, JSON.stringify(session));
  }, SESSION_KEY);
  await page.goto('/done');
  await expect(heading(page)).toBeVisible();
}

test.describe('F-01 motion never blocks an action', () => {
  test('the next screen is clickable at once while the screen change plays', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start shopping' }).click();
    const wrapper = page.locator('[data-screen-transition]');
    await expect(wrapper).toHaveAttribute('data-screen-transition', 'enter');
    expect(await wrapper.evaluate((element) => getComputedStyle(element).pointerEvents)).toBe('auto');
    // `force` skips Playwright's wait for the element to stop moving, so this proves the screen takes input during the transition.
    await page.getByRole('button', { name: 'Use demo list' }).click({ force: true });
    await expect(page).toHaveURL(/\/list$/);
  });

  test('planning: the scene is pointer-transparent and Skip animation works at once', async ({ page }) => {
    await reachPlanning(page);
    const scene = page.getByTestId('planning-scene');
    await expect(scene).toBeAttached();
    expect(await pointerEvents(page, 'planning-scene')).toBe('none');
    await expect(scene).toHaveAttribute('data-step', /^[0-3]$/);
    // With motion allowed the store lane really scrolls (the reduced-motion test below sees no animation).
    expect(await scene.evaluate((element) => getComputedStyle(element.querySelector(':scope > div > div') as Element).animationName)).not.toBe('none');
    await page.getByRole('button', { name: 'Skip animation' }).click();
    await expect(scene).toHaveAttribute('data-step', '4');
    await expect(page.getByRole('button', { name: 'See my route' })).toBeVisible();
  });

  test('a floor change plays the lift scene after the tap and never delays the confirmation', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    const floor = await reachFloorQuestion(page);
    const before = (await readSession(page))?.navigation?.confirmedCheckpoints ?? 0;
    await floor.getByRole('button', { name: "Yes, I'm here" }).click();
    const lift = page.getByTestId('floor-transition');
    await expect(lift).toBeVisible();
    await expect(lift).toHaveAttribute('data-direction', /^(up|down)$/);
    expect(await pointerEvents(page, 'floor-transition')).toBe('none');
    // The confirmation was applied without waiting for the scene.
    expect((await readSession(page))?.navigation?.confirmedCheckpoints).toBe(before + 1);
    await expect(page.getByRole('button', { name: "I've reached the checkpoint" })).toBeEnabled();
    await expect(lift.getByRole('status')).toContainText('Now on');
    await expect(lift).toBeHidden({ timeout: 6000 });
  });

  test('marking an item bought shows small sparkles and the tick is immediate', async ({ page }) => {
    test.setTimeout(120_000);
    await reachFirstStore(page);
    const label = page.getByRole('list', { name: 'Items to buy here' }).locator('label').first();
    await label.click();
    await expect(page.getByTestId('celebration')).toBeVisible();
    expect(await pointerEvents(page, 'celebration')).toBe('none');
    await expect(page.getByRole('list', { name: 'Items to buy here' }).locator('input').first()).toBeChecked();
  });

  test('completion: sparkles around Bix and the actions work at once', async ({ page }) => {
    test.setTimeout(120_000);
    await openDone(page);
    await expect(page.getByTestId('celebration')).toBeVisible();
    await page.getByRole('button', { name: 'Start a new list' }).click({ force: true });
    await expect(page).not.toHaveURL(/\/done$/);
  });
});

test.describe('F-01 reduced motion gives static states', () => {
  test.use({ reducedMotion: 'reduce' });

  test('screen change has no animation and the screen is final at once', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start shopping' }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    const state = await page.locator('[data-screen-transition]').evaluate((element) => ({ animation: getComputedStyle(element).animationName, opacity: getComputedStyle(element).opacity }));
    expect(state).toEqual({ animation: 'none', opacity: '1' });
    await page.waitForTimeout(150);
    expect(await running(page)).toBe(0);
  });

  test('planning scene has no running animation and still tracks the real stage', async ({ page }) => {
    await reachPlanning(page);
    await expect(page.getByTestId('planning-scene')).toBeAttached();
    await page.waitForTimeout(300);
    const scene = await page.getByTestId('planning-scene').evaluate((element) => {
      const track = element.querySelector<HTMLElement>(':scope > div > div');
      return { animation: track === null ? 'none' : getComputedStyle(track).animationName, running: element.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length };
    });
    expect(scene).toEqual({ animation: 'none', running: 0 });
    await page.getByRole('button', { name: 'Skip animation' }).click();
    await expect(page.getByTestId('planning-scene')).toHaveAttribute('data-step', '4');
  });

  test('lift scene shows the new floor as a static label', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    const floor = await reachFloorQuestion(page);
    await floor.getByRole('button', { name: "Yes, I'm here" }).click();
    const lift = page.getByTestId('floor-transition');
    await expect(lift).toBeVisible();
    await expect(lift.getByRole('status')).toContainText('Now on');
    await page.waitForTimeout(200);
    expect(await lift.evaluate((element) => element.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  });

  test('sparkles sit still on the completion screen', async ({ page }) => {
    test.setTimeout(120_000);
    await openDone(page);
    const sparkles = page.getByTestId('celebration');
    await expect(sparkles).toBeVisible();
    await page.waitForTimeout(200);
    expect(await sparkles.evaluate((element) => element.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  });
});
