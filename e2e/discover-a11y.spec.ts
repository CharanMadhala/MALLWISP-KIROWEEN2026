/// <reference lib="dom" />
// Automated accessibility checks for Screen 4. They do not replace a screen reader or a human keyboard pass.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function openDiscovery(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start shopping' }).click();
  await page.getByRole('button', { name: 'Use demo list' }).click();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await expect(page.locator('article[data-product-id]').first()).toBeVisible();
}

const activeLabel = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el === null ? '' : (el.getAttribute('aria-label') ?? el.textContent ?? '').trim();
  });

test.describe('Screen 4 keyboard and motion', () => {
  test('the keyboard reaches tabs, sort, tile buttons and the action bar, with a visible focus ring', async ({ page }) => {
    await openDiscovery(page);
    await page.getByRole('tab', { name: /Running shoes/ }).focus();
    const seen = new Set<string>();
    for (let n = 0; n < 40; n += 1) {
      await page.keyboard.press('Tab');
      seen.add(await activeLabel(page));
      const ring = await page.evaluate(() => {
        const el = document.activeElement;
        if (el === null || el === document.body) return 'none';
        const style = getComputedStyle(el);
        const inner = el.querySelector('*');
        const innerStyle = inner === null ? null : getComputedStyle(inner);
        return `${style.outlineStyle}|${style.boxShadow}|${innerStyle?.outlineStyle ?? ''}`;
      });
      expect(ring).not.toBe('none');
    }
    const joined = [...seen].join(' || ');
    expect(joined).toMatch(/Compare /);
    expect(joined).toMatch(/Choose /);
    expect(joined).toMatch(/Back/);
  });

  test('the sort options are reached and changed with the arrow keys', async ({ page }) => {
    await openDiscovery(page);
    await page.getByRole('radio', { name: 'Best match' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Price' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Price' })).toBeFocused();
  });

  test('a tile can be compared and chosen with the keyboard alone', async ({ page }) => {
    await openDiscovery(page);
    const first = page.locator('article[data-product-id]').first();
    await first.locator('button[aria-label^="Compare "]').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('1 to compare')).toBeVisible();
    await first.getByRole('button', { name: /^Choose / }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('1 of 3 chosen')).toBeVisible();
  });

  test('on a phone the comparison sheet traps focus, closes with Esc and returns focus to Compare', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'the sheet is phone-only');
    await openDiscovery(page);
    const toggles = page.locator('article button[aria-label^="Compare "]');
    await toggles.nth(0).click();
    await toggles.nth(1).click();
    const compare = page.getByRole('button', { name: 'Compare', exact: true });
    await compare.focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Comparison' });
    await expect(sheet).toBeVisible();
    for (let n = 0; n < 30; n += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(compare).toBeFocused();
  });

  test('with reduced motion, transitions and animations collapse to 1 ms', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDiscovery(page);
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('article button, [role="tab"], button')].slice(0, 30).map((el) => {
        const s = getComputedStyle(el);
        return [s.transitionDuration, s.animationDuration].join(',');
      }),
    );
    expect(durations.length).toBeGreaterThan(0);
    for (const d of durations) {
      for (const part of d.split(',')) {
        expect(['0s', '0.001s']).toContain(part.trim());
      }
    }
  });
});
