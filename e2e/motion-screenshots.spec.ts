// Owner review frames of the F-01 motion: the planning scene, the lift scene in sequence and the sparkles.
// Run explicitly: F1_SHOTS=1 npx playwright test motion-screenshots (writes PNG; compress to WebP before committing).
import { mkdirSync } from 'node:fs';
import { expect, heading, onStoreScreen, advance, reachNavigation, reachPlanning, SESSION_KEY, test } from './trip-support';

const OUT = 'docs/testing/f1-motion-screenshots';
test.skip(process.env['F1_SHOTS'] !== '1', 'explicit run only (F1_SHOTS=1)');

test('planning scene in motion', async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  await reachPlanning(page);
  await expect(page.getByTestId('planning-scene')).toBeAttached();
  for (const n of [0, 1, 2]) {
    await page.waitForTimeout(n === 0 ? 300 : 900);
    await page.screenshot({ path: `${OUT}/${info.project.name}-planning-${String(n)}.png` });
  }
});

test('lift scene frames', async ({ page }, info) => {
  test.setTimeout(120_000);
  mkdirSync(OUT, { recursive: true });
  await reachNavigation(page);
  const floor = page.getByRole('dialog', { name: /Are you on/ });
  for (let n = 0; n < 80 && !(await floor.isVisible().catch(() => false)); n += 1) {
    if (onStoreScreen(page) || (await page.getByRole('button', { name: 'Next stop' }).isVisible())) {
      await advance(page);
      continue;
    }
    await page.getByRole('button', { name: "I've reached the checkpoint" }).click();
    await page.waitForTimeout(50);
  }
  await floor.getByRole('button', { name: "Yes, I'm here" }).click();
  for (const [index, wait] of [200, 400, 400, 500].entries()) {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${OUT}/${info.project.name}-lift-${String(index)}.png` });
  }
});

test('completion sparkles', async ({ page }, info) => {
  test.setTimeout(120_000);
  mkdirSync(OUT, { recursive: true });
  await reachNavigation(page);
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedSteps: string[]; navigation: { order: string[] } & Record<string, unknown> };
    session.completedSteps = [...session.completedSteps, 'navigate'];
    session.navigation = { ...session.navigation, reachedStopIds: session.navigation.order, order: [], arrivedStopId: null };
    localStorage.setItem(key, JSON.stringify(session));
  }, SESSION_KEY);
  await page.goto('/done');
  await expect(heading(page)).toBeVisible();
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${OUT}/${info.project.name}-done.png` });
});
