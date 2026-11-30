import { expect, test } from '@playwright/test';

test('the page shows the game name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Paintball Hero');
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
});

test('the 3D field draws with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  const view = page.locator('#view');
  await expect(view).toHaveAttribute('data-view', 'ready');
  await expect(view.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
});
