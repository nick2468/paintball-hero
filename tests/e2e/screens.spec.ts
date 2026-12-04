import { expect, test } from '@playwright/test';
import { freezeBlue, openGame, openStart, watchErrors } from './helpers';

test('the start screen shows first, and the game waits for Play', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await openStart(page);
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
  await expect(view).toHaveAttribute('data-mode', 'start');
  // The clock does not run on the start screen.
  await page.waitForTimeout(1500);
  await expect(page.locator('#hud-clock')).toHaveText('60:00');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeHidden();
  expect(errors).toEqual([]);
});

test('P pauses: the game time stops, and Resume goes on', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await openGame(page);
  await page.keyboard.press('KeyP');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await expect(view).toHaveAttribute('data-mode', 'paused');
  const time = () => page.evaluate(() => window.paintballHeroTest?.time() ?? -1);
  const pausedAt = await time();
  await page.waitForTimeout(1000);
  expect(await time()).toBe(pausedAt);
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  await expect.poll(time).toBeGreaterThan(pausedAt);
  expect(errors).toEqual([]);
});

test('M turns the sound off and on, and the start screen switch follows', async ({ page }) => {
  await openStart(page);
  const sound = page.getByLabel('Sound on');
  await expect(sound).toBeChecked();
  await page.keyboard.press('KeyM');
  await expect(sound).not.toBeChecked();
  await page.keyboard.press('KeyM');
  await expect(sound).toBeChecked();
});

test('the controls screen changes a key, swaps, saves it, and resets', async ({ page }) => {
  test.setTimeout(90000); // It loads the 3D game twice, with 20 characters.
  const errors = watchErrors(page);
  await openStart(page);
  await page.getByRole('button', { name: 'Controls' }).click();
  await expect(page.getByRole('heading', { name: 'Controls' })).toBeVisible();
  const jump = page.locator('button[data-action="jump"]');
  const forward = page.locator('button[data-action="moveForward"]');
  await expect(jump).toHaveText('S');
  // Jump gets W, so W's old job (move forward) gets S: the two keys swap.
  await jump.click();
  await expect(jump).toHaveText('Press a key…');
  await page.keyboard.press('KeyW');
  await expect(jump).toHaveText('W');
  await expect(forward).toHaveText('S');
  // The hint shows the new keys.
  await expect(page.locator('#hint')).toContainText('S A X D to move, W to jump');
  // The keys stay after the page loads again.
  await openStart(page);
  await page.getByRole('button', { name: 'Controls' }).click();
  await expect(jump).toHaveText('W');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(jump).toHaveText('S');
  await expect(forward).toHaveText('W');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('plays from the start screen to a red win, then plays again', async ({ page }) => {
  test.setTimeout(60000); // It plays to the end screen, which is slow on a busy computer.
  const errors = watchErrors(page);
  const view = await openGame(page);
  // Freeze a blue player, so red has more points: Red 35, Blue 15.
  await freezeBlue(page, 'blue-medic-1');
  await expect(page.locator('#hud-red')).toHaveText('Red 35');
  await page.evaluate(() => window.paintballHeroTest?.endIn(1));
  await expect(page.getByRole('heading', { name: 'Red wins!' })).toBeVisible({ timeout: 15000 });
  await expect(view).toHaveAttribute('data-mode', 'ended');
  await expect(page.getByText('Points: Red 35, Blue 15')).toBeVisible();
  await expect(page.getByText('Captures: Red 0, Blue 0')).toBeVisible();
  await expect(page.locator('#end-banner')).toHaveText('VICTORY!');
  await expect(page.locator('#end-banner')).toBeVisible();
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  await expect(page.locator('#hud-red')).toHaveText('Red 25');
  expect(errors).toEqual([]);
});

test('the end screen shows the best score, and "New best score!" only when red beats an old one', async ({
  page,
}) => {
  test.setTimeout(90000); // It plays to the end screen twice, which is slow on a busy computer.
  const errors = watchErrors(page);
  const view = await openGame(page);
  await page.evaluate(() => window.paintballHeroTest?.clearBestScore());
  // Game 1: red wins no points, the first best score. There was nothing to beat, so it
  // is not called new (James, phase 14).
  await page.evaluate(() => window.paintballHeroTest?.endIn(1));
  await expect(view).toHaveAttribute('data-mode', 'ended', { timeout: 15000 });
  await expect(page.locator('#end-won')).toHaveText('Points won this game: 0');
  await expect(page.locator('#end-best')).toHaveText('Best score: 0');
  await expect(page.getByText('New best score!')).toBeHidden();
  // Game 2: red freezes a blue player and wins 10 points, which beats it (SPEC 18.11).
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  await freezeBlue(page, 'blue-medic-1');
  await expect(page.locator('#hud-red')).toHaveText('Red 35');
  await page.evaluate(() => window.paintballHeroTest?.endIn(1));
  await expect(view).toHaveAttribute('data-mode', 'ended', { timeout: 15000 });
  await expect(page.locator('#end-won')).toHaveText('Points won this game: 10');
  await expect(page.locator('#end-best')).toHaveText('Best score: 10');
  await expect(page.getByText('New best score!')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the same points when time runs out is a tie, with no victory banner', async ({ page }) => {
  test.setTimeout(60000); // It plays to the end screen, which is slow on a busy computer.
  const errors = watchErrors(page);
  await openGame(page);
  await page.evaluate(() => window.paintballHeroTest?.endIn(1));
  await expect(page.getByRole('heading', { name: "It's a tie!" })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator('#end-banner')).toBeHidden();
  await page.getByRole('button', { name: 'Quit to start screen' }).click();
  await expect(page.getByRole('heading', { name: 'Paintball Hero' })).toBeVisible();
  expect(errors).toEqual([]);
});
