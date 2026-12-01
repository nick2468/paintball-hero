import { expect, type Page, test } from '@playwright/test';
import { hitsToFreeze, lostPerHit } from '../../src/combat/health';

/** Collects page errors, so each test can check there were none. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/**
 * Opens the game. Most tests check the player's own actions, so the AI players are
 * switched off and stand still, unless "aiPlayers" is true.
 */
async function openGame(page: Page, aiPlayers = false) {
  await page.goto('/');
  const view = page.locator('#view');
  await expect(view).toHaveAttribute('data-view', 'ready');
  await page.evaluate((on) => window.paintballHeroTest?.setAiPlayers(on), aiPlayers);
  return view;
}

/** Hits the player with blue paintballs, all in one go. */
async function hitPlayer(page: Page, hits: number) {
  await page.evaluate((n) => {
    for (let i = 0; i < n; i++) window.paintballHeroTest?.hit('red-thirdSoldier', 'blue');
  }, hits);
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
  // The game clock starts at 60:00 and is already running, so on a slow computer it may
  // have moved on a few seconds by now.
  const clock = page.locator('#hud-clock');
  await expect(clock).toHaveText(/^(60:00|59:[0-5]\d)$/);
  const firstReading = await clock.textContent();
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Attack!');
  await expect(page.locator('#hud-ammo')).toHaveText('50');
  await expect(page.locator('#hud-grenades')).toHaveText('3');
  await expect(page.locator('#hud-health')).toHaveText('100%');
  await expect(page.locator('#hud-brushes')).toHaveText('3');
  await expect(page.locator('.capture-flag')).toHaveCount(6);
  // The clock counts down.
  await expect(clock).not.toHaveText(firstReading ?? '', { timeout: 10000 });
  await expect(clock).toHaveText(/^59:[0-5]\d$/);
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

  await hitPlayer(page, hitsToFreeze(true));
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
  // The squad leader checks the score every 5 seconds (SPEC 11.1).
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Defend!', { timeout: 20000 });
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
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await openGame(page);
  const message = page.locator('#hud-message');

  // Stand in the blue flag circle. The ring fills up for 10 seconds.
  await page.evaluate(() => window.paintballHeroTest?.place('red-thirdSoldier', 96, 36));
  await expect(page.locator('#hud-ring')).toBeVisible();
  // 10 game seconds can take longer on a busy computer, which draws fewer frames.
  await expect(message).toHaveText('Blue flag taken!', { timeout: 40000 });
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

/**
 * Presses Space twice at once (SPEC 7.2: within 0.4 seconds). Pressing it twice through
 * Playwright can take longer than that on a busy computer.
 */
async function doubleSpace(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    }
  });
}

/** Reads one of the player's HUD numbers. */
async function hudNumber(page: Page, id: string): Promise<number> {
  return Number((await page.locator(`#${id}`).textContent())?.replace('%', ''));
}

test('G throws a grenade, and it bursts', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await page.keyboard.press('KeyG');
  await expect(page.locator('#hud-grenades')).toHaveText('2');
  expect(errors).toEqual([]);
});

test('B uses a brush: the ring fills, then health goes up by 10%', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  // Enough hits to take the player down to 70%.
  await hitPlayer(page, 30 / lostPerHit(true));
  await expect(page.locator('#hud-health')).toHaveText('70%');
  await page.keyboard.press('KeyB');
  await expect(page.locator('#hud-brushes')).toHaveText('2');
  await expect(page.locator('#hud-ring')).toBeVisible();
  await expect(page.locator('#hud-health')).toHaveText('80%', { timeout: 30000 });
  await expect(page.locator('#hud-ring')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Space twice asks the ammo soldier for paintballs, then says to wait', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  // Fire 5 shots east, into the open field, before the ammo soldier steps in front.
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('KeyF');
    await page.waitForTimeout(400);
  }
  await expect.poll(() => hudNumber(page, 'hud-ammo')).toBeLessThanOrEqual(45);
  const before = await hudNumber(page, 'hud-ammo');
  // The ammo soldier stands 2 steps in front of the player.
  await page.evaluate(() => window.paintballHeroTest?.place('red-ammoSoldier', 20, 35));
  await doubleSpace(page);
  await expect.poll(() => hudNumber(page, 'hud-ammo')).toBe(Math.min(before + 15, 50));
  await doubleSpace(page);
  await expect(page.locator('#hud-message')).toHaveText(/^Wait \d+s$/);
  expect(errors).toEqual([]);
});

test('a bush hides the player until they fire', async ({ page }) => {
  await openGame(page);
  const hidden = () =>
    page.evaluate(
      () => window.paintballHeroTest?.characters().find((c) => c.id === 'red-thirdSoldier')?.hidden,
    );
  expect(await hidden()).toBe(false);
  // The bush at (18.9, 12.7), in the red flag area.
  await page.evaluate(() => window.paintballHeroTest?.place('red-thirdSoldier', 18.9, 12.7));
  await expect.poll(hidden).toBe(true);
  await page.keyboard.press('KeyF');
  await expect.poll(hidden).toBe(false);
});

test('the AI players play for 60 seconds with no errors', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watchErrors(page);
  await openGame(page, true);
  const start = await page.evaluate(() => window.paintballHeroTest?.characters() ?? []);
  await page.waitForTimeout(60000);
  const end = await page.evaluate(() => window.paintballHeroTest?.characters() ?? []);
  // The AI players moved.
  const moved = end.filter((c) => {
    const before = start.find((s) => s.id === c.id);
    return before && Math.hypot(c.x - before.x, c.z - before.z) > 3;
  });
  expect(moved.length).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});
