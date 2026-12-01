/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

const WHITE = 'rgb(255, 255, 255)';
const HAIRLINE = 'rgb(235, 230, 221)';
const NIGHT = 'rgb(27, 21, 51)';

test.describe('page frame', () => {
  test('is a 1180px column with white sides and hairline edges at 1440px', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const frame = page.locator('main').locator('..');
    const box = await frame.boundingBox();
    expect(box?.width).toBe(1180);
    expect(box?.x).toBe(130);
    await expect(page.locator('body')).toHaveCSS('background-color', WHITE);
    await expect(frame).toHaveCSS('background-color', WHITE);
    await expect(frame).toHaveCSS('border-left', `1px solid ${HAIRLINE}`);
    await expect(frame).toHaveCSS('border-right', `1px solid ${HAIRLINE}`);
  });

  test('has no side borders at 1180px', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.goto('/');
    await expect(page.locator('main').locator('..')).toHaveCSS('border-left-width', '0px');
  });
});

test.describe('placeholder page shell', () => {
  test('shows the light header at step 0, one h1 and the footer labels', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header');
    await expect(header).toHaveCSS('background-color', WHITE);
    await expect(header).toHaveCSS('border-bottom', `1px solid ${HAIRLINE}`);
    await expect(header).toHaveCSS('position', 'sticky');
    await expect(header.getByRole('link', { name: 'MallWisp home' })).toHaveAttribute('href', '/');
    await expect(header.getByRole('list')).toHaveCount(0);
    await expect(header.getByRole('button', { name: 'Start over' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const footer = page.locator('footer');
    await expect(footer.getByText('Prototype data, not affiliated with any real mall or brand')).toBeVisible();
    await expect(footer.getByText('Demo prices')).toBeVisible();
    await expect(footer.getByText('Schematic map, not an official floor plan')).toBeVisible();
  });

  test('footer labels wrap at 390px without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.client);
    const label = page.locator('footer').getByText('Prototype data, not affiliated with any real mall or brand');
    const box = await label.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
  });
});

test.describe('header variants and responsive behaviour', () => {
  test('light and night headers use their own colours', async ({ page }) => {
    await page.goto('/gallery.html');
    const light = page.locator('#header-light-3 header');
    const night = page.locator('#header-night-3 header');
    await expect(light).toHaveCSS('background-color', WHITE);
    await expect(light).toHaveCSS('border-bottom-width', '1px');
    await expect(night).toHaveCSS('background-color', NIGHT);
    await expect(night).toHaveCSS('border-bottom', '2px solid rgb(140, 122, 170)');
    await expect(night).toHaveCSS('color', 'rgb(244, 240, 255)');
  });

  test('current step pill and upcoming text colours', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/gallery.html');
    const lightPill = page.locator('#header-light-3').getByText('Discover', { exact: true });
    await expect(lightPill).toHaveCSS('background-color', 'rgb(230, 222, 255)');
    const nightPill = page.locator('#header-night-3').getByText('Discover', { exact: true });
    await expect(nightPill).toHaveCSS('background-color', 'rgb(183, 164, 245)');
    await expect(nightPill).toHaveCSS('color', 'rgb(17, 17, 17)');
    const nightUpcoming = page.locator('#header-night-3').getByText('Route', { exact: true });
    await expect(nightUpcoming).toHaveCSS('color', 'rgb(201, 190, 234)');
  });

  for (const [width, full] of [
    [901, true],
    [900, false],
  ] as const) {
    test(`journey progress ${full ? 'shows full names' : 'shows the compact label'} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/gallery.html');
      const header = page.locator('#header-light-3');
      const list = header.getByRole('list', { name: 'Journey progress' });
      const compact = header.getByText('Step 3 of 7 · Discover');
      if (full) {
        await expect(list).toBeVisible();
        await expect(compact).toBeHidden();
      } else {
        await expect(list).toBeHidden();
        await expect(compact).toBeVisible();
      }
    });
  }

  for (const [width, iconOnly] of [
    [561, false],
    [560, true],
  ] as const) {
    test(`start over is ${iconOnly ? 'a 44px icon button' : 'a text button'} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/gallery.html');
      const button = page.locator('#header-light-3').getByRole('button', { name: 'Start over' });
      const face = button.locator('> span');
      const box = await face.boundingBox();
      if (iconOnly) {
        // Same face as the approved preview (44px wide, 40px tall) with a 44px tall hit area.
        expect(box?.width).toBe(44);
        expect(box?.height).toBe(40);
        const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
        const belowFace = (box?.y ?? 0) + (box?.height ?? 0) + 1;
        const hit = await page.evaluate(
          ({ px, py }) => document.elementFromPoint(px, py)?.closest('button')?.getAttribute('aria-label') ?? null,
          { px: x, py: belowFace },
        );
        expect(hit).toBe('Start over');
      } else {
        expect(box?.width).toBeGreaterThan(80);
      }
    });
  }

  test('current step has aria-current, completed steps are plain text without destinations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/gallery.html');
    const header = page.locator('#header-light-3');
    await expect(header.locator('[aria-current="step"]')).toHaveText('Discover');
    await expect(header.getByRole('list').getByRole('link')).toHaveCount(0);
    const withLinks = page.locator('#header-night-1');
    await expect(withLinks.locator('[aria-current="step"]')).toHaveText('Describe');
  });
});
