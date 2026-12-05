import { expect, type Page, test } from '@playwright/test';
import { playerId } from '../../src/characters/roster';
import { bases } from '../../src/field/layout';
import { health, mortar } from '../../src/settings';
import { openGame, watchErrors } from './helpers';

const redMortar = bases.red.mortar;
/** Where the test fires the shot: a blue player stands here. */
const target = { x: 40, z: 35 };

async function place(page: Page, id: string, x: number, z: number) {
  await page.evaluate(([who, a, b]) => window.paintballHeroTest?.place(who, a, b), [
    id,
    x,
    z,
  ] as const);
}

const healthOf = (page: Page, id: string) =>
  page.evaluate(
    (who) => window.paintballHeroTest?.characters().find((c) => c.id === who)?.health,
    id,
  );
const gameTime = (page: Page) => page.evaluate(() => window.paintballHeroTest?.time() ?? -1);

test('E opens the mortar map in reach, and E again shuts it', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  const map = page.getByRole('heading', { name: 'Mortar' });
  // Out of reach, E does nothing.
  await page.keyboard.press('KeyE');
  await expect(map).toBeHidden();
  await place(page, playerId, redMortar.x + 1.5, redMortar.z);
  await page.keyboard.press('KeyE');
  await expect(map).toBeVisible();
  await expect(page.locator('#mortar-load')).toHaveText('Loaded: click or tap a spot to fire');
  await page.keyboard.press('KeyE');
  await expect(map).toBeHidden();
  // The map shuts, and the game is still playing, not paused.
  await expect(page.locator('#view')).toHaveAttribute('data-mode', 'playing');
  expect(errors).toEqual([]);
});

test('a click on the mortar map fires a shot that lands there 3 seconds later', async ({
  page,
}) => {
  // It waits for game seconds, which are slow on a busy computer.
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await openGame(page);
  await place(page, playerId, redMortar.x + 1.5, redMortar.z);
  await place(page, 'blue-rifleman-1', target.x, target.z);
  await page.keyboard.press('KeyE');
  const canvas = page.locator('#mortar-canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No map');
  const firedAt = await gameTime(page);
  await page.mouse.click(
    // The map stands up tall, with red at the bottom: east is up, south is right.
    box.x + (target.z / 70) * box.width,
    box.y + (1 - target.x / 120) * box.height,
  );
  // The map stays open, and counts down the load (James, play test).
  await expect(page.locator('#mortar-load')).toHaveText(/^Loading: \d+s$/);
  await expect(canvas).toBeVisible();
  // The shot lands on the blue player, who loses 30%, 3 game seconds after it was fired.
  await expect
    .poll(() => healthOf(page, 'blue-rifleman-1'), { timeout: 60000 })
    .toBe(health.full - mortar.nearLoss);
  expect((await gameTime(page)) - firedAt).toBeGreaterThanOrEqual(mortar.flightSeconds - 0.1);
  expect(errors).toEqual([]);
});
