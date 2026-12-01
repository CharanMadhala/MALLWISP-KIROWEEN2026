/// <reference lib="dom" />
import { expect, test as base } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const BIX_VIOLET = 'rgb(95, 70, 121)';
const PRIMARY = 'rgb(183, 164, 245)';

type Zone = 'light' | 'night';
const ZONES: Zone[] = ['light', 'night'];

function zoneOf(page: Page, zone: Zone): Locator {
  return page.locator(`#${zone}`);
}

// Every test fails on a console error or a page error, and starts on the gallery page.
const test = base.extend<{ gallery: undefined }>({
  gallery: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(error.message));
      await page.goto('/gallery.html');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('MallWisp components');
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

test('gallery is noindex and sets no inline script', async ({ page }) => {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(await page.locator('script:not([src])').count()).toBe(0);
});

for (const zone of ZONES) {
  test.describe(`keyboard operation on ${zone}`, () => {
    test('Tabs: arrows wrap, Home and End jump, only the selected tab is tabbable', async ({ page }) => {
      const tabs = zoneOf(page, zone).getByRole('tablist');
      const tab = (name: string) => tabs.getByRole('tab', { name, exact: true });
      await expect(tab('UGF')).toHaveAttribute('tabindex', '0');
      await expect(tab('FF')).toHaveAttribute('tabindex', '-1');

      await tab('UGF').focus();
      await page.keyboard.press('ArrowRight');
      await expect(tab('FF')).toBeFocused();
      await expect(tab('FF')).toHaveAttribute('aria-selected', 'true');
      await expect(tab('UGF')).toHaveAttribute('aria-selected', 'false');

      await page.keyboard.press('End');
      await expect(tab('TF')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(tab('LGF')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(tab('TF')).toBeFocused();
      await page.keyboard.press('Home');
      await expect(tab('LGF')).toBeFocused();
      await expect(tab('LGF')).toHaveAttribute('aria-selected', 'true');
    });

    test('Confirm dialog: opens on cancel focus, Esc closes and focus returns to the trigger', async ({ page }) => {
      const trigger = zoneOf(page, zone).getByRole('button', { name: 'Open confirm dialog' });
      const dialog = zoneOf(page, zone).getByRole('dialog', { name: 'Start over?' });
      await expect(dialog).toBeHidden();
      await trigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Start over' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('Tabs: click selects one tab', async ({ page }) => {
      const tabs = zoneOf(page, zone).getByRole('tablist');
      await tabs.getByRole('tab', { name: 'SF', exact: true }).click();
      await expect(tabs.locator('[aria-selected="true"]')).toHaveCount(1);
      await expect(tabs.getByRole('tab', { name: 'SF', exact: true })).toHaveAttribute('aria-selected', 'true');
    });

    test('Checkbox toggles with Space and a disabled checkbox ignores clicks', async ({ page }) => {
      const compare = zoneOf(page, zone).getByRole('checkbox', { name: 'Compare' });
      await compare.focus();
      await expect(compare).not.toBeChecked();
      await page.keyboard.press('Space');
      await expect(compare).toBeChecked();
      await page.keyboard.press('Space');
      await expect(compare).not.toBeChecked();

      const disabled = zoneOf(page, zone).getByRole('checkbox', { name: 'Unavailable' });
      await expect(disabled).toBeDisabled();
      await disabled.click({ force: true });
      await expect(disabled).not.toBeChecked();
    });

    test('RadioGroup moves with arrow keys and skips a disabled option', async ({ page }) => {
      const group = zoneOf(page, zone).getByRole('group', { name: 'Moving between floors' });
      const radio = (name: string) => group.getByRole('radio', { name });
      await expect(radio('Lifts')).toBeChecked();
      await radio('Lifts').focus();
      await page.keyboard.press('ArrowRight');
      await expect(radio('Public stairs')).toBeChecked();
      await page.keyboard.press('ArrowRight');
      await expect(radio('Escalators')).toBeChecked();
      await expect(radio('Closed option')).toBeDisabled();
    });

    test('Switch toggles with Space and a disabled switch ignores clicks', async ({ page }) => {
      const off = zoneOf(page, zone).getByRole('switch', { name: 'Switch off' });
      await off.focus();
      await page.keyboard.press('Space');
      await expect(off).toBeChecked();

      const disabled = zoneOf(page, zone).getByRole('switch', { name: 'Disabled switch' });
      await expect(disabled).toBeDisabled();
      await disabled.click({ force: true });
      await expect(disabled).not.toBeChecked();
    });

    test('Chip toggles aria-pressed with Enter and a disabled chip ignores clicks', async ({ page }) => {
      const chip = zoneOf(page, zone).getByRole('button', { name: 'Washrooms' });
      await expect(chip).toHaveAttribute('aria-pressed', 'false');
      await chip.focus();
      await page.keyboard.press('Enter');
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('Space');
      await expect(chip).toHaveAttribute('aria-pressed', 'false');

      const disabled = zoneOf(page, zone).getByRole('button', { name: 'Disabled chip' });
      await disabled.click({ force: true });
      await expect(disabled).toHaveAttribute('aria-pressed', 'false');
    });

    test('disabled buttons ignore activation and a blocked button stays focusable', async ({ page }) => {
      const area = zoneOf(page, zone);
      const disabled = area.getByRole('button', { name: 'Disabled', exact: true });
      await expect(disabled).toBeDisabled();
      const blocked = area.getByRole('button', { name: 'Blocked' });
      await expect(blocked).toHaveAttribute('aria-disabled', 'true');
      expect(await blocked.evaluate((element) => (element as HTMLButtonElement).disabled)).toBe(false);
      await blocked.focus();
      await expect(blocked).toBeFocused();
      await expect(blocked).toHaveCSS('cursor', 'not-allowed');
      await expect(blocked).toHaveCSS('opacity', '0.55');
    });

    test('Tooltip opens on hover and focus, closes on Escape and outside press, and stays on the trigger', async ({
      page,
    }) => {
      const area = zoneOf(page, zone);
      const trigger = area.getByRole('button', { name: 'Why this match?' });
      const bubble = area.getByRole('tooltip');
      await expect(trigger).toHaveAttribute('aria-describedby', (await bubble.getAttribute('id')) ?? '');
      await expect(bubble).toHaveCSS('opacity', '0');

      await trigger.hover();
      await expect(bubble).toHaveCSS('opacity', '1');
      await page.mouse.move(0, 0);
      await expect(bubble).toHaveCSS('opacity', '0');

      await trigger.focus();
      await page.keyboard.press('Shift');
      await expect(bubble).toHaveCSS('opacity', '1');
      await page.keyboard.press('Escape');
      await expect(bubble).toHaveCSS('opacity', '0');
      await expect(trigger).toBeFocused();

      await trigger.click();
      await page.mouse.move(0, 0);
      await expect(bubble).toHaveCSS('opacity', '1');
      await page.getByRole('heading', { level: 1 }).click();
      await expect(bubble).toHaveCSS('opacity', '0');
    });
  });
}

test('Tooltip toggles with a tap and closes with a second tap or a tap outside', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Needs a touch device (the mobile project).');
  const area = zoneOf(page, 'light');
  const trigger = area.getByRole('button', { name: 'Why this match?' });
  const bubble = area.getByRole('tooltip');
  await trigger.tap();
  await expect(bubble).toHaveCSS('opacity', '1');
  await trigger.tap();
  await expect(bubble).toHaveCSS('opacity', '0');
  await trigger.tap();
  await expect(bubble).toHaveCSS('opacity', '1');
  await page.getByRole('heading', { level: 1 }).tap();
  await expect(bubble).toHaveCSS('opacity', '0');
});

test.describe('focus ring', () => {
  test('is 3px bix-violet on light surfaces and primary on night', async ({ page }) => {
    const light = zoneOf(page, 'light').getByRole('button', { name: 'Secondary', exact: true });
    await light.focus();
    await page.keyboard.press('Shift');
    await expect(light).toHaveCSS('outline-width', '3px');
    await expect(light).toHaveCSS('outline-style', 'solid');
    await expect(light).toHaveCSS('outline-color', BIX_VIOLET);
    await expect(light).toHaveCSS('outline-offset', '3px');

    const night = zoneOf(page, 'night').getByRole('button', { name: 'Secondary', exact: true });
    await night.focus();
    await page.keyboard.press('Shift');
    await expect(night).toHaveCSS('outline-width', '3px');
    await expect(night).toHaveCSS('outline-color', PRIMARY);
  });

  test('inputs show a 3px ring without a blur', async ({ page }) => {
    const input = zoneOf(page, 'light').getByLabel('Item name');
    await input.focus();
    // The ring fades in over 180ms, so wait for the settled value.
    await expect
      .poll(() => input.evaluate((element) => getComputedStyle(element).boxShadow))
      .toBe(`${BIX_VIOLET} 0px 0px 0px 3px`);
    const nightInput = zoneOf(page, 'night').getByLabel('Item name');
    await nightInput.focus();
    await expect
      .poll(() => nightInput.evaluate((element) => getComputedStyle(element).boxShadow))
      .toBe(`${PRIMARY} 0px 0px 0px 3px`);
  });

  test('tabs use a primary outline at a 2px offset', async ({ page }) => {
    const tab = zoneOf(page, 'light').getByRole('tab', { name: 'UGF', exact: true });
    await tab.focus();
    await page.keyboard.press('Shift');
    await expect(tab).toHaveCSS('outline-width', '3px');
    await expect(tab).toHaveCSS('outline-color', PRIMARY);
    await expect(tab).toHaveCSS('outline-offset', '2px');
  });

  test('selection controls draw the ring on their visible box', async ({ page }) => {
    const checkbox = zoneOf(page, 'light').getByRole('checkbox', { name: 'Compare' });
    await checkbox.focus();
    await page.keyboard.press('Shift');
    const box = zoneOf(page, 'light').locator('label', { hasText: 'Compare' }).locator('span[class*="box"]');
    await expect(box).toHaveCSS('outline-width', '3px');
    await expect(box).toHaveCSS('outline-color', BIX_VIOLET);
  });
});

test.describe('press offsets', () => {
  test('button face is lifted 4px at rest, 6px on hover and 0 when pressed', async ({ page }) => {
    const button = zoneOf(page, 'light').getByRole('button', { name: 'Secondary', exact: true });
    const face = button.locator('> span');
    await page.mouse.move(0, 0);
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)');
    await button.hover();
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -6)');
    await page.mouse.down();
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await page.mouse.up();
  });

  test('interactive card face is lifted 4px at rest, 6px on hover and 0 when pressed', async ({ page }) => {
    const card = zoneOf(page, 'light').getByRole('link', { name: /Interactive link card/ });
    const face = card.locator('> span');
    await page.mouse.move(0, 0);
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)');
    await card.hover();
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -6)');
    await page.mouse.down();
    await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await page.mouse.up();
  });

  test('a disabled button keeps the rest offset when hovered', async ({ page }) => {
    const button = zoneOf(page, 'light').getByRole('button', { name: 'Disabled', exact: true });
    await button.hover({ force: true });
    await expect(button.locator('> span')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)');
  });
});

test.describe('reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('transitions run for 1ms', async ({ page }) => {
    const face = zoneOf(page, 'light').getByRole('button', { name: 'Secondary', exact: true }).locator('> span');
    await expect(face).toHaveCSS('transition-duration', /^0\.001s/);
  });

  test('the loader is static: one iteration of 1ms that ends at rest', async ({ page }) => {
    const dot = zoneOf(page, 'light').getByRole('status', { name: 'Loading' }).locator('span').first();
    const info = await dot.evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      return {
        duration: style.animationDuration,
        iterations: style.animationIterationCount,
      };
    });
    expect(info).toEqual({ duration: '0.001s', iterations: '1' });
    await expect
      .poll(() => dot.evaluate((element) => getComputedStyle(element, '::before').transform))
      .toBe('matrix(1, 0, 0, 1, 0, -4)');
  });
});
