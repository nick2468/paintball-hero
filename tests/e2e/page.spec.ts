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

  // The player faces east at the start, so W moves them east (larger x). Hold W until
  // they have moved, because a busy computer draws fewer frames each second.
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => Number(await view.getAttribute('data-player-x')), { timeout: 15000 })
    .toBeGreaterThan(19);
  await page.keyboard.up('KeyW');
  await expect(view).toHaveAttribute('data-player-z', '35.00');
  expect(errors).toEqual([]);
});

test('12 characters are on the field: 11 models, and the player as an arm and gun', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  await expect(view).toHaveAttribute('data-characters', '12');
  await expect(view).toHaveAttribute('data-character-models', '11');
  expect(errors).toEqual([]);
});

/** Reads a character's health from the dev-only test helpers. */
async function healthOf(page: Page, id: string): Promise<number> {
  return page.evaluate((who) => {
    const found = window.paintballHeroTest?.characters().find((c) => c.id === who);
    return found ? found.health : -1;
  }, id);
}

test('shooting an enemy takes their health, and uses paintballs', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  // Stand a blue soldier 8 steps in front of the player, who faces east.
  await page.evaluate(() => window.paintballHeroTest?.place('blue-thirdSoldier', 26, 35));

  // Tap F until a paintball hits. Each shot strays a little, so some may miss.
  await expect
    .poll(
      async () => {
        await page.keyboard.press('KeyF');
        return healthOf(page, 'blue-thirdSoldier');
      },
      { timeout: 20000, intervals: [400] },
    )
    .toBeLessThan(100);
  expect(Number(await view.getAttribute('data-player-paintballs'))).toBeLessThan(50);
  expect(errors).toEqual([]);
});

test('the player freezes at 0% health and can respawn', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  const frozen = page.locator('#frozen');
  await expect(frozen).toBeHidden();

  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.paintballHeroTest?.hit('red-thirdSoldier', 'blue'));
  }
  await expect(view).toHaveAttribute('data-player-health', '0');
  await expect(frozen).toBeVisible();
  await expect(page.getByRole('heading', { name: 'You are frozen!' })).toBeVisible();

  await page.getByRole('button', { name: 'Wait for a medic' }).click();
  await expect(page.getByText('Waiting for a medic…')).toBeVisible();

  await page.getByRole('button', { name: 'Respawn at the flag (-5 points)' }).click();
  await expect(frozen).toBeHidden();
  await expect(view).toHaveAttribute('data-player-health', '100');
  expect(errors).toEqual([]);
});
