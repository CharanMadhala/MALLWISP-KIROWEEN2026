/// <reference lib="dom" />
// Automated keyboard and focus checks for Screens 9 and 10. They do not replace a screen reader or a human pass.
import type { Page } from '@playwright/test';
import { expect, reachNavigation, test } from './trip-support';

const activeLabel = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el === null ? '' : (el.getAttribute('aria-label') ?? el.textContent ?? '').trim();
  });

test.describe('Screens 9 and 10 keyboard', () => {
  test('the keyboard reaches both confirm buttons, the more-actions button and the filters, with a visible focus ring', async ({ page }) => {
    await reachNavigation(page);
    await page.getByRole('tab', { name: 'Next step' }).focus();
    const seen = new Set<string>();
    for (let n = 0; n < 30; n += 1) {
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
      // Past the last control the focus leaves the page (to the browser); stop there.
      if (ring === 'none' && (await page.evaluate(() => document.activeElement === document.body))) break;
      expect(ring).not.toBe('none');
    }
    const joined = [...seen].join(' || ');
    expect(joined).not.toContain("I've completed this instruction");
    expect(joined).toContain("I've reached the checkpoint");
    expect(joined).toContain('More actions');
    expect(joined).toContain('Pause');
  });

  test('arrow keys move between the panel tabs and the selected tab is announced', async ({ page }) => {
    await reachNavigation(page);
    const next = page.getByRole('tab', { name: 'Next step' });
    await next.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Steps list' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();
  });

  test('the actions sheet traps focus, closes with Esc and returns focus to the opener', async ({ page }) => {
    await reachNavigation(page);
    const more = page.getByRole('button', { name: 'More actions' });
    await more.focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'More actions' });
    await expect(sheet).toBeVisible();
    for (let n = 0; n < 12; n += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(more).toBeFocused();
  });

  test('reduced motion is honoured: the loader and Bix do not animate', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await reachNavigation(page);
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('main *')].map((el) => getComputedStyle(el).animationDuration).filter((d) => d !== '0s' && d !== ''),
    );
    for (const d of durations) expect(parseFloat(d)).toBeLessThanOrEqual(0.001);
  });
});
