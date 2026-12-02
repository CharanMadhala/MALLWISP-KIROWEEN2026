/// <reference lib="dom" />
// F1 (decision 0026): the site-wide Bix companion. It must never overlap a control, never take pointer events, never
// appear together with a screen's own Bix, and it must be possible to hide it for good.
import type { Page } from '@playwright/test';
import { visitScreens } from './quality-support';
import { expect, test } from './trip-support';

const PREFERENCE_KEY = 'mallwisp.bix.v1';
const COMPANION = '[data-testid="bix-companion"]';
/** Same notion of "control" as the app: anything a shopper can press, type into or tab to, plus sticky and fixed bars and the map. */
const CONTROLS = "a[href], button, input, select, textarea, summary, [role='button'], [role='switch'], [role='tab'], [tabindex]:not([tabindex='-1']), canvas";

interface Report {
  where: string;
  present: boolean;
  placed: boolean;
  pointerEvents: string;
  ownBix: boolean;
  overlaps: string[];
}

async function inspect(page: Page, where: string): Promise<Report> {
  // The companion checks the page 120 ms after a change, then places itself in the next frame.
  await page.waitForTimeout(450);
  return page.evaluate(
    ([companionSelector, controlSelector, name]) => {
      const companion = document.querySelector(companionSelector as string);
      const ownBix = [...document.querySelectorAll('main [data-bix-sprite]')].some((el) => el.getClientRects().length > 0);
      if (companion === null) return { where: name as string, present: false, placed: false, pointerEvents: '', ownBix, overlaps: [] };
      const placed = companion.getAttribute('data-bix-placed') === 'true';
      const box = companion.getBoundingClientRect();
      const overlaps: string[] = [];
      const blockers = new Set<Element>(document.querySelectorAll(controlSelector as string));
      for (const element of document.body.querySelectorAll('*')) {
        const position = getComputedStyle(element).position;
        if (position === 'fixed' || position === 'sticky') blockers.add(element);
      }
      if (placed) {
        for (const element of blockers) {
          if (companion.contains(element)) continue;
          if (element.getClientRects().length === 0) continue;
          const other = element.getBoundingClientRect();
          if (other.width <= 0 || other.height <= 0) continue;
          const hit = box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top;
          if (hit) overlaps.push(`${element.tagName.toLowerCase()} ${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30)}`);
        }
      }
      return { where: name as string, present: true, placed, pointerEvents: getComputedStyle(companion).pointerEvents, ownBix, overlaps };
    },
    [COMPANION, CONTROLS, where],
  );
}

test.describe('Bix companion', () => {
  test('on every screen it overlaps no control, takes no pointer events and never doubles a screen sprite', async ({ page }) => {
    test.setTimeout(300_000);
    const reports: Report[] = [];
    await visitScreens(page, async (where) => {
      reports.push(await inspect(page, where));
    });
    for (const report of reports) {
      expect.soft(report.overlaps, `${report.where} overlaps`).toEqual([]);
      if (report.present) expect.soft(report.pointerEvents, `${report.where} pointer events`).toBe('none');
      if (report.ownBix) expect.soft(report.present, `${report.where} shows its own Bix, so no companion`).toBe(false);
    }
    // The companion is allowed to hide when no spot is free, but it must show up somewhere in the journey.
    expect(reports.some((report) => report.present && report.placed), JSON.stringify(reports.map((r) => [r.where, r.present, r.placed]))).toBe(true);
  });

  test('Hide Bix removes the companion and the in-screen sprites, and survives reload and Start over', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main [data-bix-sprite]').first()).toBeVisible();
    await page.getByText('Hide Bix', { exact: true }).click();
    await expect(page.getByRole('switch', { name: 'Hide Bix' })).toBeChecked();
    await expect(page.locator('[data-bix-sprite]')).toHaveCount(0);
    await expect(page.locator(COMPANION)).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), PREFERENCE_KEY)).toBe('{"v":1,"hidden":true}');

    await page.reload();
    await expect(page.getByRole('switch', { name: 'Hide Bix' })).toBeChecked();
    await expect(page.locator('[data-bix-sprite]')).toHaveCount(0);

    await page.getByRole('button', { name: 'Start shopping' }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    await page.getByRole('button', { name: 'Start over' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('switch', { name: 'Hide Bix' })).toBeChecked();
    await expect(page.locator('[data-bix-sprite], ' + COMPANION)).toHaveCount(0);

    await page.getByText('Hide Bix', { exact: true }).click();
    await expect(page.locator('main [data-bix-sprite]').first()).toBeVisible();
  });

  test('an invalid stored preference means Bix is shown', async ({ page }) => {
    await page.addInitScript((key) => {
      localStorage.setItem(key, '{"v":9,"hidden":"maybe"}');
    }, PREFERENCE_KEY);
    await page.goto('/');
    await expect(page.locator('main [data-bix-sprite]').first()).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Hide Bix' })).not.toBeChecked();
  });

  test('the navigation More actions sheet has the Hide Bix switch', async ({ page }) => {
    test.setTimeout(90_000);
    const { reachNavigation } = await import('./trip-support');
    await reachNavigation(page);
    await page.getByRole('button', { name: 'More actions' }).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByText('Hide Bix', { exact: true }).click();
    await expect(sheet.getByRole('switch', { name: 'Hide Bix' })).toBeChecked();
    expect(await page.evaluate((key) => localStorage.getItem(key), PREFERENCE_KEY)).toBe('{"v":1,"hidden":true}');
    await sheet.getByText('Hide Bix', { exact: true }).click();
    await expect(sheet.getByRole('switch', { name: 'Hide Bix' })).not.toBeChecked();
  });
});

test.describe('Bix companion with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('is static: no animation runs on the companion and the page marks it static', async ({ page }) => {
    await page.goto('/no-such-page');
    await page.waitForTimeout(600);
    const result = await page.evaluate((selector) => {
      const companion = document.querySelector(selector);
      const running = document.getAnimations().filter((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target ?? null;
        return companion !== null && target !== null && companion.contains(target);
      });
      return { present: companion !== null, motion: companion?.getAttribute('data-bix-motion') ?? null, running: running.length };
    }, COMPANION);
    expect(result.running).toBe(0);
    if (result.present) expect(result.motion).toBe('static');
  });
});
