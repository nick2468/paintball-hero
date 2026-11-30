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

test('the page has the game name as its title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Paintball Hero');
});

test('the HUD shows the score, the timer, the order and the load', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await expect(page.locator('#hud-red')).toHaveText('Red 25');
  await expect(page.locator('#hud-blue')).toHaveText('Blue 25');
  await expect(page.locator('#hud-clock')).toHaveText('60:00');
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Attack!');
  await expect(page.locator('#hud-ammo')).toHaveText('50');
  await expect(page.locator('#hud-grenades')).toHaveText('3');
  await expect(page.locator('#hud-health')).toHaveText('100%');
  await expect(page.locator('#hud-brushes')).toHaveText('3');
  await expect(page.locator('.capture-flag')).toHaveCount(6);
  // The clock counts down.
  await expect(page.locator('#hud-clock')).toHaveText('59:59', { timeout: 10000 });
  expect(errors).toEqual([]);
});

test('freezing an enemy moves 10 points to the red team', async ({ page }) => {
  await openGame(page);
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.paintballHeroTest?.hit('blue-medic', 'red'));
  }
  await expect(page.locator('#hud-red')).toHaveText('Red 35');
  await expect(page.locator('#hud-blue')).toHaveText('Blue 15');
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
  // Stand a blue soldier 8 steps in front of the player, who faces east. (Not much longer,
  // or he would take the red flag: he is in the red flag circle.)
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
  // Being frozen moved 10 points to blue, and respawning moved 5 more.
  await expect(page.locator('#hud-red')).toHaveText('Red 10');
  await expect(page.locator('#hud-blue')).toHaveText('Blue 40');
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Defend!');
  expect(errors).toEqual([]);
});

test('a HUD message shows for 2 seconds', async ({ page }) => {
  await openGame(page);
  const message = page.locator('#hud-message');
  await page.evaluate(() => window.paintballHeroTest?.message('Red flag taken!'));
  await expect(message).toBeVisible();
  await expect(message).toHaveText('Red flag taken!');
  await expect(message).toBeHidden({ timeout: 4000 });
});

test('the player takes the blue flag and captures it', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openGame(page);
  const message = page.locator('#hud-message');

  // Stand in the blue flag circle. The ring fills up for 10 seconds.
  await page.evaluate(() => window.paintballHeroTest?.place('red-thirdSoldier', 96, 36));
  await expect(page.locator('#hud-ring')).toBeVisible();
  await expect(message).toHaveText('Blue flag taken!', { timeout: 20000 });
  await expect(page.locator('#hud-ring')).toBeHidden();
  await expect(page.locator('#hud-red')).toHaveText('Red 40');
  await expect(page.locator('#hud-blue')).toHaveText('Blue 10');

  // Carry it into the red flag circle: a capture.
  await page.evaluate(() => window.paintballHeroTest?.place('red-thirdSoldier', 23, 35));
  await expect(message).toHaveText('Red captures!');
  await expect(page.locator('#hud-captures-red .capture-flag.won')).toHaveCount(1);
  await expect(page.locator('#hud-red')).toHaveText('Red 40');
  expect(errors).toEqual([]);
});
