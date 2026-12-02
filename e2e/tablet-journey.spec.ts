/// <reference lib="dom" />
// S10: the whole demo journey at tablet width (768 x 1024, touch). Skips on every other project on purpose, because the
// width is what is under test. Checks: no horizontal overflow on any screen, the two-column product grid
// (design-system-screens section 8: 561 to 820 px), the compact header progress, route summary, navigation panel, done,
// plus axe at this width. Phones and desktop are covered by the other specs.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { visitScreens } from './quality-support';
import { expect, test } from './trip-support';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function noOverflow(page: Page, where: string): Promise<void> {
  const widths = await page.evaluate(() => ({
    scroll: document.scrollingElement?.scrollWidth ?? 0,
    inner: window.innerWidth,
  }));
  expect.soft(widths.scroll, `${where}: horizontal overflow`).toBeLessThanOrEqual(widths.inner);
}

test('every screen fits 768 px wide, the grid has two columns and axe finds nothing serious', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'Tablet project only (768 x 1024).');
  test.setTimeout(300_000);
  expect(page.viewportSize()).toEqual({ width: 768, height: 1024 });
  await visitScreens(page, async (where) => {
    await noOverflow(page, where);

    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const blocking = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect.soft(
      blocking.map((v) => `${where}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
    ).toEqual([]);

    if (where === 'discover') {
      const columns = await page
        .locator('[role="list"][aria-label^="Products for"]')
        .first()
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(columns).toBe(2);
    }
    if (where === 'route') {
      await expect(page.getByText(/Schematic map, not an official floor plan/).first()).toBeVisible();
      await expect(page.locator('[data-store-id]').first()).toBeVisible();
    }
    if (where === 'navigate') {
      await expect(page.getByTestId('instruction')).toBeVisible();
      await expect(page.getByRole('button', { name: "I've reached the checkpoint" })).toBeVisible();
    }
    if (where === 'done') {
      await expect(page.getByRole('heading', { name: 'Bought' })).toBeVisible();
    }
    if (where !== 'welcome' && where !== 'not-found') {
      // Below 901 px the progress list is replaced by compact "Step n of 7" text.
      await expect(page.getByText(/Step \d of 7/).first()).toBeVisible();
    }
  });
});
