import { expect, type Page, test } from '@playwright/test';
import { openStart, watchErrors } from './helpers';

/** Presses a role's minus or plus button in the Game options panel. */
async function press(page: Page, role: string, by: 1 | -1, times = 1) {
  for (let i = 0; i < times; i++)
    await page.locator(`[data-role="${role}"][data-by="${by}"]`).click();
}

const count = (page: Page, role: string) => page.locator(`[data-count="${role}"]`);

test('the Game options panel changes the teams and the role, and the game uses them', async ({
  page,
}) => {
  // Each click waits for a frame of the 3D field behind the panel, which is slow here.
  test.setTimeout(90000);
  const errors = watchErrors(page);
  const view = await openStart(page);
  await page.getByRole('button', { name: 'Game options' }).click();
  await expect(page.getByRole('heading', { name: 'Game options' })).toBeVisible();
  // The starting numbers: 10 a side (James, question 26). The team is full, so plus is grey.
  await expect(count(page, 'rifleman')).toHaveText('4');
  await expect(page.locator('#options-total')).toContainText('Each team: 10');
  await expect(page.locator('[data-role="subMachineGunner"][data-by="1"]')).toBeDisabled();
  // 0 medics and 1 sub-machine gunner: 9 a side. There can't be fewer than 0 medics.
  await press(page, 'medic', -1, 2);
  await press(page, 'subMachineGunner', 1);
  await expect(page.locator('[data-role="medic"][data-by="-1"]')).toBeDisabled();
  await expect(page.locator('#options-total')).toContainText('Each team: 9');
  // Play as the squad leader.
  await page.getByRole('button', { name: 'Role before' }).click();
  await expect(page.locator('#options-role')).toHaveText('Squad leader');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.evaluate(() => window.paintballHeroTest?.setAiPlayers(false));
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  await expect(view).toHaveAttribute('data-characters', '18');
  await expect(view).toHaveAttribute('data-player-id', 'red-squadLeader-1');
  // The squad leader gives the order with O (James, question 28).
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Attack!');
  await page.keyboard.press('KeyO');
  await expect(page.locator('#hud-order')).toHaveText('Squad leader: Defend!');
  expect(errors).toEqual([]);
});

test('the options come back after a reload only when "Remember" is ticked', async ({ page }) => {
  test.setTimeout(90000); // It loads the 3D game 3 times, and each click waits for a frame.
  await openStart(page);
  await page.getByRole('button', { name: 'Game options' }).click();
  const remember = page.getByLabel('Remember these options');
  await expect(remember).toBeChecked(); // James, question 29.
  await press(page, 'rifleman', -1, 2);
  await expect(count(page, 'rifleman')).toHaveText('2');

  // Ticked: they come back.
  const view = await openStart(page);
  await expect(view).toHaveAttribute('data-characters', '16');
  await page.getByRole('button', { name: 'Game options' }).click();
  await expect(count(page, 'rifleman')).toHaveText('2');

  // Not ticked: the starting numbers come back, and the box stays unticked.
  await remember.uncheck();
  await openStart(page);
  await page.getByRole('button', { name: 'Game options' }).click();
  await expect(count(page, 'rifleman')).toHaveText('4');
  await expect(remember).not.toBeChecked();
});
