import { expect, test } from '@playwright/test';

test('the page shows the game name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Paintball Hero');
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
});
