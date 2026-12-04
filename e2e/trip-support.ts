/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

export const SESSION_KEY = 'mallwisp.session';

/** Every test fails on a console error or a page error, except a failed request (the AI endpoints are blocked on purpose). */
export const test = base.extend<{ watch: undefined }>({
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

export { expect };

export const heading = (page: Page) => page.getByRole('heading', { level: 1 });

export interface StoredSession {
  completedSteps: string[];
  start: { nodeId: string; label: string; floor: string } | null;
  preference: 'lift' | 'escalator' | 'stairs';
  manualOrder: string[] | null;
  removedStoreIds: string[];
  chosenProducts: Record<string, string[]>;
  shoppingList: { id: string; name: string }[];
  paused: boolean;
  navigation: {
    anchorNodeId: string;
    order: string[];
    confirmedCheckpoints: number;
    instructionsDone: number;
    reachedStopIds: string[];
    skippedStopIds: string[];
    facilityStopIds: string[];
    arrivedStopId: string | null;
    purchasedItemIds: string[];
    doneStoreIds: string[];
    walkedM: number;
    walkedMs: number;
    exiting: boolean;
  } | null;
}

export async function readSession(page: Page): Promise<StoredSession | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as StoredSession);
  }, SESSION_KEY);
}

/** Welcome, the demo list, one product chosen in every item tab, a pillar start. Ends on /planning. */
export async function reachPlanning(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await expect(page.locator('article[data-product-id]').first()).toBeVisible();
  const tabs = page.getByRole('tablist', { name: 'Shopping items' }).getByRole('tab');
  await expect(tabs).toHaveCount(3);
  const count = await tabs.count();
  for (let n = 0; n < count; n += 1) {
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
}

/** From /planning: skip the animation and open the route summary. */
export async function openRoute(page: Page) {
  await page.getByRole('button', { name: 'Skip animation' }).click();
  await page.getByRole('button', { name: 'See my route' }).click();
  await expect(page).toHaveURL(/\/route$/);
  await expect(heading(page)).toHaveText('Your shopping route');
  await expect(page.locator('[data-store-id]').first()).toBeVisible();
}

/** The visible "Start navigation" (desktop) or "Start" (phone) button. */
export const startButton = (page: Page) => page.getByRole('button', { name: /^Start( navigation)?$/ });

/** From a confirmed route: start navigation and wait for the first instruction. */
export async function openNavigation(page: Page) {
  await startButton(page).click();
  await expect(page).toHaveURL(/\/navigate$/);
  await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
}

/** Welcome to the first navigation instruction, using the demo list and a pillar start. */
export async function reachNavigation(page: Page) {
  await reachPlanning(page);
  await openRoute(page);
  await openNavigation(page);
}

const nav = async (page: Page) => (await readSession(page))?.navigation ?? null;

/** Presses "I've reached the checkpoint" and answers the floor-change question when it appears. */
export async function reachCheckpoint(page: Page) {
  const before = await nav(page);
  await page.getByRole('button', { name: "I've reached the checkpoint" }).click();
  const floor = page.getByRole('dialog', { name: /Are you on/ });
  if (await floor.isVisible().catch(() => false)) await floor.getByRole('button', { name: "Yes, I'm here" }).click();
  await expect.poll(async () => JSON.stringify(await nav(page))).not.toBe(JSON.stringify(before));
}

export const onStoreScreen = (page: Page) => /\/store\/[^/]+$/.test(page.url());

/**
 * One move forward on the way to the end: leaves a store checklist (Next destination, or Finish journey on the last),
 * dismisses a facility "Stop reached" card, or confirms the next checkpoint. Returns false once /done is open.
 */
export async function advance(page: Page, onStore?: () => Promise<void>): Promise<boolean> {
  if (/\/done$/.test(page.url())) return false;
  if (onStoreScreen(page)) {
    // The store screen loads on demand (S12): wait until one of its two leave buttons is there.
    await expect(page.getByRole('button', { name: /^(Finish journey|Next destination)$/ })).toBeVisible();
    await onStore?.();
    // S12: leaving with unticked items asks first; these flows mean to go on.
    const goOnAnyway = async () => {
      const anyway = page.getByRole('dialog', { name: /not ticked/ }).getByRole('button', { name: /^(Finish|Continue)$/ });
      if (await anyway.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await anyway.click();
    };
    const finish = page.getByRole('button', { name: 'Finish journey' });
    if (await finish.isVisible()) {
      await finish.click();
      await goOnAnyway();
      await expect(page).toHaveURL(/\/done$/);
      return false;
    }
    await page.getByRole('button', { name: 'Next destination' }).click();
    await goOnAnyway();
    await expect(page).toHaveURL(/\/navigate$/);
    return true;
  }
  const next = page.getByRole('button', { name: 'Next stop' });
  if (await next.isVisible()) {
    await next.click();
    return true;
  }
  const finish = page.getByRole('button', { name: 'Finish', exact: true });
  if (await finish.isVisible()) {
    await finish.click();
    await expect(page).toHaveURL(/\/done$/);
    return false;
  }
  await reachCheckpoint(page);
  return true;
}
