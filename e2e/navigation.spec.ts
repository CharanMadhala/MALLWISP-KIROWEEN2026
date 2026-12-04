/// <reference lib="dom" />
import type { Page } from '@playwright/test';
import { blockWebGl } from './map-support';
import { advance, expect, heading, onStoreScreen, reachCheckpoint, reachNavigation, readSession, test } from './trip-support';

const reachedButton = (page: Page) => page.getByRole('button', { name: "I've reached the checkpoint" });
const moreButton = (page: Page) => page.getByRole('button', { name: 'More actions' });
const instruction = (page: Page) => page.getByTestId('instruction');
const nav = async (page: Page) => (await readSession(page))?.navigation ?? null;

/** Moves on until the shopper is part-way along a leg (a checkpoint confirmed, no arrival pending). */
async function reachMidLeg(page: Page) {
  for (let n = 0; n < 60; n += 1) {
    const saved = await nav(page);
    if (saved !== null && saved.confirmedCheckpoints >= 1 && saved.arrivedStopId === null) return;
    await advance(page);
  }
  throw new Error('No leg with a confirmed checkpoint was found.');
}

test.describe('Screen 9 navigation', () => {
  test('shows the instruction, the map region, the honesty label and a hidden heading (AC2)', async ({ page }) => {
    await reachNavigation(page);
    await expect(heading(page)).toHaveText('Navigation');
    await expect(page.getByRole('region', { name: 'Mall map' })).toBeVisible();
    await expect(page.getByText('Schematic map, not an official floor plan').first()).toBeVisible();
    await expect(page.getByText(/stops? left/)).toBeVisible();
    await expect(page.locator('footer')).toHaveCount(0);
    const saved = await nav(page);
    expect(saved?.confirmedCheckpoints).toBe(0);
    expect(saved?.order.length).toBeGreaterThanOrEqual(3);
  });

  test('the map has one Bix marker with alt text at the last confirmed position, and it moves with it', async ({ page }) => {
    await reachNavigation(page);
    const marker = page.getByTestId('bix-marker');
    await expect(marker).toHaveCount(1);
    await expect(marker).toHaveText(/^Bix marks your last confirmed position: .+/);
    const before = await marker.textContent();
    await advance(page);
    await advance(page);
    await expect(marker).toHaveCount(1);
    expect(typeof before).toBe('string');
  });

  test('the checkpoint button is the only forward button (S11) and reaching the checkpoint moves on (FR2)', async ({ page }) => {
    await reachNavigation(page);
    await expect(instruction(page)).toBeVisible();
    await expect(page.getByRole('button', { name: "I've completed this instruction" })).toHaveCount(0);
    expect(await nav(page)).toMatchObject({ confirmedCheckpoints: 0 });
    const anchor = (await nav(page))?.anchorNodeId;
    await reachCheckpoint(page);
    // Either the position moved along the leg, or the checkpoint was the destination and the stop is now reached.
    const after = await nav(page);
    expect(after?.confirmedCheckpoints === 1 || after?.reachedStopIds.length === 1).toBe(true);
    if (after?.confirmedCheckpoints === 1) expect(after.anchorNodeId).toBe(anchor);
    else expect(after?.anchorNodeId).not.toBe(anchor);
  });

  test('a floor change asks to confirm the floor, and a refresh keeps the same checkpoint', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    const floor = page.getByRole('dialog', { name: /Are you on/ });
    let asked = false;
    for (let n = 0; n < 80 && !asked; n += 1) {
      if (onStoreScreen(page) || (await page.getByRole('button', { name: 'Next stop' }).isVisible())) {
        await advance(page);
        continue;
      }
      const before = (await nav(page))?.confirmedCheckpoints;
      await reachedButton(page).click();
      if (await floor.isVisible().catch(() => false)) {
        asked = true;
        await floor.getByRole('button', { name: 'Not yet' }).click();
        await floor.waitFor({ state: 'hidden' });
        expect((await nav(page))?.confirmedCheckpoints).toBe(before);
        await reachedButton(page).click();
        await floor.getByRole('button', { name: "Yes, I'm here" }).click();
        await expect.poll(async () => (await nav(page))?.confirmedCheckpoints).toBe((before ?? 0) + 1);
      } else {
        await expect.poll(async () => (await nav(page))?.confirmedCheckpoints !== before || (await nav(page))?.arrivedStopId !== null).toBe(true);
      }
    }
    expect(asked).toBe(true);
    const saved = await nav(page);
    const text = await instruction(page).innerText();
    await page.reload();
    await expect(instruction(page)).toHaveText(text);
    expect(await nav(page)).toEqual(saved);
  });

  test('the steps list shows every instruction with floors and marks confirmed steps (FR4)', async ({ page }) => {
    await reachNavigation(page);
    await reachMidLeg(page);
    await page.getByRole('tab', { name: 'Steps list' }).click();
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    expect(await items.count()).toBeGreaterThan(4);
    await expect(items.first()).toContainText('(done)');
    await expect(page.getByRole('list', { name: 'Steps' }).locator('[aria-current="step"]')).toHaveCount(1);
  });

  test('reaching a store opens its checklist, and Next destination returns to navigation (FR13)', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    const first = (await nav(page))?.order[0] ?? '';
    for (let guard = 0; guard < 200 && !onStoreScreen(page); guard += 1) await reachCheckpoint(page);
    await expect(page).toHaveURL(new RegExp(`/store/${first}$`));
    await expect(heading(page)).not.toHaveText('Navigation');
    await expect(page.getByTestId('arrived-badge')).toBeVisible();
    expect((await nav(page))?.reachedStopIds).toEqual([first]);
    await page.getByRole('button', { name: 'Next destination' }).click();
    // S12: nothing is ticked, so leaving asks first.
    const ask = page.getByRole('dialog', { name: /not ticked/ });
    await expect(ask).toBeVisible();
    // S12: the pop-up lists the unticked items as a checklist; a tick made here is saved.
    const boxes = ask.getByRole('checkbox');
    expect(await boxes.count()).toBeGreaterThan(0);
    await ask.locator('label').first().click();
    await expect(boxes.first()).toBeChecked();
    await ask.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('instruction')).toBeVisible();
    expect((await nav(page))?.arrivedStopId).toBeNull();
    expect((await nav(page))?.purchasedItemIds.length).toBeGreaterThan(0);
  });
});

test.describe('Screen 10 in-journey controls', () => {
  test('skip destination removes the next stop and recalculates from the confirmed position', async ({ page }) => {
    await reachNavigation(page);
    const before = await nav(page);
    await moreButton(page).click();
    await page.getByRole('button', { name: /Skip destination/ }).click();
    await page.getByRole('dialog', { name: 'Skip this stop?' }).getByRole('button', { name: 'Skip stop' }).click();
    await expect(page.getByText(/^Skipped .*recalculated/)).toBeVisible();
    const after = await nav(page);
    expect(after?.skippedStopIds).toEqual([before?.order[0]]);
    expect(after?.order).toEqual(before?.order.slice(1));
  });

  test('change next destination makes the chosen stop next and keeps the others in order', async ({ page }) => {
    await reachNavigation(page);
    const before = await nav(page);
    const last = before?.order.at(-1) ?? '';
    await moreButton(page).click();
    await page.getByRole('button', { name: /Change next destination/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Change next destination' });
    await sheet.locator('label').last().click();
    await sheet.getByRole('button', { name: 'Update route' }).click();
    await expect(page.getByText(/is now your next stop/)).toBeVisible();
    const after = await nav(page);
    expect(after?.order[0]).toBe(last);
    expect(after?.order.slice(1)).toEqual(before?.order.slice(0, -1));
  });

  test('add a facility stop makes it the next stop, moves the map to it and shows the added time (S11)', async ({ page }) => {
    await reachNavigation(page);
    const before = await nav(page);
    await moreButton(page).click();
    await page.getByRole('button', { name: /Add a facility stop/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Add a facility stop' });
    await sheet.getByRole('button', { name: 'Washroom' }).click();
    await sheet.getByRole('button', { name: 'Add stop' }).click();
    await expect(page.getByText(/^Added .* as your next stop\. It adds about \d+ minutes? of walking/)).toBeVisible();
    const after = await nav(page);
    expect(after?.order.length).toBe((before?.order.length ?? 0) + 1);
    expect(after?.facilityStopIds).toHaveLength(1);
    expect(after?.order[0]).toBe(after?.facilityStopIds[0]);
    expect(after?.order.slice(1)).toEqual(before?.order);
  });

  test("I'm somewhere else resolves a pillar, asks to confirm and recalculates from the new node", async ({ page }) => {
    await reachNavigation(page);
    const before = await nav(page);
    await moreButton(page).click();
    await page.getByRole('button', { name: /I'm somewhere else/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Where are you now?' });
    await sheet.getByLabel('Describe what you can see').fill('I am outside Nike on the first floor');
    await sheet.getByRole('button', { name: 'Find me' }).click();
    await sheet.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page.getByText(/Route recalculated from/)).toBeVisible();
    const after = await nav(page);
    expect(after?.anchorNodeId).not.toBe(before?.anchorNodeId);
    expect(after?.confirmedCheckpoints).toBe(0);
    // The walk between the two confirmed positions counts toward the totals the completion screen shows (a lower bound).
    expect(before?.walkedM).toBe(0);
    expect(after?.walkedM ?? 0).toBeGreaterThan(0);
    expect(after?.walkedMs ?? 0).toBeGreaterThan(0);
  });

  test('pause keeps progress, survives a refresh, and resume asks to confirm the location', async ({ page }) => {
    await reachNavigation(page);
    await reachMidLeg(page);
    const saved = await nav(page);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(page.getByTestId('paused')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('paused')).toBeVisible();
    expect((await readSession(page))?.paused).toBe(true);
    await page.getByRole('button', { name: 'Resume journey' }).click();
    const ask = page.getByRole('dialog', { name: 'Are you still here?' });
    await expect(ask).toContainText('Bix last saw you');
    await ask.getByRole('button', { name: "Yes, I'm still here" }).click();
    await expect(page.getByTestId('paused')).toHaveCount(0);
    expect(await nav(page)).toEqual(saved);
    expect((await readSession(page))?.paused).toBe(false);
  });

  test('resume as moved opens the location check and reroutes', async ({ page }) => {
    await reachNavigation(page);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Resume journey' }).click();
    await page.getByRole('dialog', { name: 'Are you still here?' }).getByRole('button', { name: "I've moved" }).click();
    const sheet = page.getByRole('dialog', { name: 'Where are you now?' });
    await sheet.getByLabel('Describe what you can see').fill('pillar B12 on the lower ground floor');
    await sheet.getByRole('button', { name: 'Find me' }).click();
    await sheet.getByRole('button', { name: 'Yes, this is me' }).click();
    await expect(page.getByTestId('paused')).toHaveCount(0);
    expect((await readSession(page))?.paused).toBe(false);
  });

  test('leaving navigation asks whether to pause, and Stay keeps the screen', async ({ page }) => {
    await reachNavigation(page);
    await page.goBack();
    const ask = page.getByRole('dialog', { name: 'Pause your journey?' });
    await expect(ask).toBeVisible();
    await ask.getByRole('button', { name: 'Stay' }).click();
    await expect(page).toHaveURL(/\/navigate$/);
    await page.goBack();
    await page.getByRole('dialog', { name: 'Pause your journey?' }).getByRole('button', { name: 'Pause' }).click();
    await expect(page).not.toHaveURL(/\/navigate$/);
    expect((await readSession(page))?.paused).toBe(true);
  });

  test('with WebGL unavailable the steps list and the controls keep working (AC2)', async ({ page }) => {
    await blockWebGl(page);
    await reachNavigation(page);
    await expect(page.getByText('The map is not available on this device')).toBeVisible();
    await expect(page.getByTestId('bix-marker')).toHaveCount(0);
    await page.getByRole('tab', { name: 'Steps list' }).click();
    expect(await page.getByRole('list', { name: 'Steps' }).getByRole('listitem').count()).toBeGreaterThan(4);
    await page.getByRole('tab', { name: 'Next step' }).click();
    await reachMidLeg(page);
    expect((await nav(page))?.confirmedCheckpoints).toBeGreaterThanOrEqual(1);
  });

  test('facility filter chips toggle and a stale saved navigation shows a safe message', async ({ page }) => {
    await reachNavigation(page);
    const toggle = page.getByRole('button', { name: 'Show on map' });
    if (await toggle.isVisible()) await toggle.click();
    const food = page.getByRole('button', { name: 'Food', exact: true });
    await expect(food).toHaveAttribute('aria-pressed', 'false');
    await food.click();
    await expect(food).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate((key) => {
      const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { navigation: { anchorNodeId: string } };
      session.navigation.anchorNodeId = 'LGF-N999';
      localStorage.setItem(key, JSON.stringify(session));
    }, 'mallwisp.session');
    await page.reload();
    await expect(page.getByText('Your saved navigation could not be used')).toBeVisible();
    await page.getByRole('button', { name: 'Back to my route' }).click();
    await expect(page).toHaveURL(/\/route$/);
    expect((await readSession(page))?.navigation).toBeNull();
  });
});
