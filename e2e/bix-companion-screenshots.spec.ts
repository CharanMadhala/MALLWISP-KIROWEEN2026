// Owner review screenshots of the Bix companion (option A), viewport only so the fixed companion is visible.
// Run explicitly: F1_SHOTS=1 npx playwright test bix-companion-screenshots
import { mkdirSync } from 'node:fs';
import { visitScreens } from './quality-support';
import { test } from './trip-support';

const OUT = 'docs/testing/f1-screenshots';
test.skip(process.env['F1_SHOTS'] !== '1', 'explicit run only (F1_SHOTS=1)');

test('companion on several screens and states, then hidden', async ({ page }, info) => {
  test.setTimeout(300_000);
  mkdirSync(OUT, { recursive: true });
  const p = info.project.name;
  const wanted = new Set(['not-found', 'assistant', 'list', 'start-candidates', 'route', 'paused', 'done']);
  await visitScreens(page, async (where) => {
    if (!wanted.has(where)) return;
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${p}-a-${where}.png` });
  });
  await page.goto('/no-such-page');
  await page.getByText('Hide Bix', { exact: true }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${p}-a-hidden.png` });
});
