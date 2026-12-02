/// <reference lib="dom" />
// S9a (I-15): automated accessibility pass on every built screen at both viewports. Automated checks do not replace a
// screen reader or a human pass (listed as owner checks in docs/testing/s9a-verification.md).
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { visitPaused, visitScreens } from './quality-support';
import { expect, test } from './trip-support';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Rules with a recorded reason (decision 0024). Empty means no exemptions. */
const EXEMPT_RULES: string[] = [];

async function scan(page: Page, where: string): Promise<void> {
  const result = await new AxeBuilder({ page }).withTags(TAGS).disableRules(EXEMPT_RULES).analyze();
  const blocking = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const summary = blocking.map((v) => `${where}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect.soft(summary).toEqual([]);
  // Moderate and minor findings are reported but do not fail the run.
  const rest = result.violations.filter((v) => v.impact !== 'serious' && v.impact !== 'critical');
  if (rest.length > 0) test.info().annotations.push({ type: 'axe-minor', description: `${where}: ${rest.map((v) => v.id).join(', ')}` });
}

test.describe('axe on every screen', () => {
  test('every screen and state has no serious or critical violations', async ({ page }) => {
    test.setTimeout(300_000);
    await visitScreens(page, (where) => scan(page, where));
  });

  test('the paused state has no serious or critical violations', async ({ page }) => {
    await visitPaused(page, (where) => scan(page, where));
  });
});
