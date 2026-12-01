// Owner review screenshots for Screens 5 and 8 next to their previews (not baselines).
// Run explicitly: S6_SHOTS=1 npx playwright test route-screenshots
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { expect, openRoute, reachPlanning, test } from './trip-support';

const OUT = 'docs/testing/s6-screenshots';
test.skip(process.env['S6_SHOTS'] !== '1', 'explicit run only (S6_SHOTS=1)');

test('planning: running, done, failed', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await reachPlanning(page);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${info.project.name}-planning-running.png`, fullPage: true });
  await page.getByRole('button', { name: 'Skip animation' }).click();
  await page.screenshot({ path: `${OUT}/${info.project.name}-planning-done.png`, fullPage: true });
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { start: { nodeId: string } };
    session.start.nodeId = 'LGF-N999';
    localStorage.setItem(key, JSON.stringify(session));
  }, 'mallwisp.session');
  await page.reload();
  await expect(page.getByText("A valid route can't be made")).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: `${OUT}/${info.project.name}-planning-failed.png`, fullPage: true });
});

test('route: ready, recalculating, too many lifts', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await reachPlanning(page);
  await openRoute(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${info.project.name}-route-ready.png`, fullPage: true });
  await page.getByRole('group', { name: 'Moving between floors' }).getByText('Lifts').click();
  await page.screenshot({ path: `${OUT}/${info.project.name}-route-recalc.png`, fullPage: false });
  await expect(page.getByText('Recalculating your route…')).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/${info.project.name}-route-lifts.png`, fullPage: true });
});

test('design previews', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  for (const name of ['05-planning', '08-route']) {
    await page.goto(pathToFileURL(resolve(`design/previews/${name}.html`)).href);
    await page.waitForTimeout(name === '05-planning' ? 4500 : 1500);
    await page.screenshot({ path: `${OUT}/${info.project.name}-preview-${name}.png`, fullPage: true });
  }
});
