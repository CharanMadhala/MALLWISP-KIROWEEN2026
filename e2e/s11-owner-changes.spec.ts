// S11 owner changes: Switch store returns to the route, the route reveal on scroll, and the completion Bix.
import { expect, heading, openRoute, reachNavigation, reachPlanning, readSession, SESSION_KEY, test } from './trip-support';

test.describe('S11 owner changes', () => {
  test('Switch store opens that item only and Back to route returns with the same start', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const before = await readSession(page);
    await page.getByRole('button', { name: /^Switch store for / }).first().click();
    await expect(page).toHaveURL(/\/discover$/);
    await expect(page.getByRole('tab')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /^Continue/ })).toHaveCount(0);
    // Choose a different product for the item, then go straight back.
    await page.getByRole('button', { name: /^Choose / }).first().click();
    await page.getByRole('button', { name: 'Back to route' }).click();
    await expect(page).toHaveURL(/\/route$/);
    await expect(heading(page)).toHaveText('Your shopping route');
    const after = await readSession(page);
    expect(after?.start).toEqual(before?.start);
    expect(after?.chosenProducts).not.toEqual(before?.chosenProducts);
  });

  test('route items fade out when less than half is on screen and back in when scrolled to', async ({ page }) => {
    await reachPlanning(page);
    await openRoute(page);
    const first = page.locator('[data-reveal]').first();
    // On phones the trip summary sits above the timeline, so the first item may start below the fold.
    await first.evaluate((el) => {
      el.scrollIntoView({ block: 'center' });
    });
    await expect(first).toHaveAttribute('data-visible', 'true');
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    const offscreen = await first.evaluate((el) => el.getBoundingClientRect().bottom < el.getBoundingClientRect().height / 2);
    if (offscreen) await expect(first).toHaveAttribute('data-visible', 'false');
    await first.evaluate((el) => {
      el.scrollIntoView({ block: 'center' });
    });
    await expect(first).toHaveAttribute('data-visible', 'true');
  });

  test('navigation: the instruction card sits above the map up to 820 px, and beside it on laptops (option S)', async ({ page }) => {
    await reachNavigation(page);
    const panel = await page.getByRole('complementary', { name: 'Instructions' }).boundingBox();
    const map = await page.getByRole('region', { name: 'Map' }).boundingBox();
    if (panel === null || map === null) throw new Error('panel or map not laid out');
    const width = page.viewportSize()?.width ?? 0;
    if (width <= 820) expect(panel.y + panel.height).toBeLessThanOrEqual(map.y + 1);
    else expect(panel.x).toBeGreaterThan(map.x);
  });

  test('completion: Bix flies in, then celebrates with the sparkles', async ({ page }) => {
    test.setTimeout(120_000);
    await reachNavigation(page);
    await page.evaluate((key) => {
      const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedSteps: string[]; navigation: { order: string[] } & Record<string, unknown> };
      session.completedSteps = [...session.completedSteps, 'navigate'];
      session.navigation = { ...session.navigation, reachedStopIds: session.navigation.order, order: [], arrivedStopId: null };
      localStorage.setItem(key, JSON.stringify(session));
    }, SESSION_KEY);
    await page.goto('/done');
    const bix = page.getByTestId('celebrate-bix');
    await expect(bix).toBeAttached();
    await expect(bix).toHaveAttribute('data-phase', 'celebrate');
    await expect(page.getByTestId('celebration')).toBeVisible();
  });
});
