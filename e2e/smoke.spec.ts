import { expect, test } from '@playwright/test';

test('welcome page renders without console errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  await page.goto('/');

  await expect(page).toHaveTitle('Welcome - MallWisp');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toContainText('Your personal mall guide');
  expect(problems).toEqual([]);
});
