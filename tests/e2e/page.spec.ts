import { expect, type Page, test } from '@playwright/test';

/** Collects page errors, so each test can check there were none. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function openGame(page: Page) {
  await page.goto('/');
  const view = page.locator('#view');
  await expect(view).toHaveAttribute('data-view', 'ready');
  return view;
}

test('the page shows the game name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Paintball Hero');
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
});

test('the 3D field draws with no errors', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  await expect(view.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the player starts at the red normal spawn point and walks forward with W', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  await expect(view).toHaveAttribute('data-player-x', '18.00');
  await expect(view).toHaveAttribute('data-player-z', '35.00');

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyW');

  // The player faces east at the start, so W moves them east (larger x).
  const x = Number(await view.getAttribute('data-player-x'));
  expect(x).toBeGreaterThan(19);
  await expect(view).toHaveAttribute('data-player-z', '35.00');
  expect(errors).toEqual([]);
});
