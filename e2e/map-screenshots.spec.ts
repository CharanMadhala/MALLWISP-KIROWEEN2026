// Owner review screenshots (not baselines). Run explicitly: S3_SHOTS=1 npx playwright test map-screenshots
import { mkdirSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { blockWebGl } from './map-support';

const OUT = 'docs/testing/s3-screenshots';
test.skip(process.env['S3_SHOTS'] !== '1', 'explicit run only (S3_SHOTS=1)');

const CASES: { name: string; query: string; webgl?: false }[] = [
  { name: 'stacked-LGF-route', query: '?floor=LGF&mode=stacked' },
  { name: 'stacked-FF-route', query: '?floor=FF&mode=stacked' },
  { name: 'stacked-SF-route', query: '?floor=SF&mode=stacked' },
  { name: 'active-only-UGF-route', query: '?floor=UGF&mode=active-only' },
  { name: 'active-only-TF-no-route', query: '?floor=TF&mode=active-only&route=0' },
  { name: 'fixture-layout', query: '?data=fixture' },
  { name: 'webgl-unavailable', query: '?floor=FF', webgl: false },
];

for (const c of CASES) {
  test(`screenshot ${c.name}`, async ({ page }, info) => {
    mkdirSync(OUT, { recursive: true });
    if (c.webgl === false) await blockWebGl(page);
    await page.goto(`/map.html${c.query}`);
    await page.evaluate(() => document.fonts.ready);
    if (c.webgl === false) {
      await expect(page.locator('[data-renderer]')).toHaveAttribute('data-renderer', 'fallback');
    } else {
      await expect(page.locator('[data-renderer]')).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });
      await page.waitForTimeout(1500);
    }
    await page.screenshot({ path: `${OUT}/${info.project.name}-${c.name}.png`, fullPage: true });
  });
}
