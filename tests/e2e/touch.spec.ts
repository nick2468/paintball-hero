import { expect, type Page, test } from '@playwright/test';
import { playerId } from '../../src/characters/roster';
import { bases } from '../../src/field/layout';
import { load } from '../../src/settings';
import { openGame, openStart, watchErrors } from './helpers';

// A touch screen with no mouse, about the size of James's iPad (SPEC 17.2).
test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } });

/** Sends one finger's touch to an element: down, moves, or up. */
async function finger(
  page: Page,
  selector: string,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  id: number,
  x: number,
  y: number,
) {
  await page.locator(selector).dispatchEvent(type, {
    pointerId: id,
    pointerType: 'touch',
    isPrimary: id === 1,
    clientX: x,
    clientY: y,
    bubbles: true,
  });
}

const player = (page: Page) =>
  page.evaluate((id) => window.paintballHeroTest?.characters().find((c) => c.id === id), playerId);

test('a touch screen says "Tap Play to start" and has no Controls button', async ({ page }) => {
  await openStart(page);
  await expect(page.getByText('Tap Play to start')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Controls' })).toBeHidden();
  await expect(page.locator('#touch')).toBeHidden(); // Only while playing.
});

test('the touch controls move, aim and shoot, with 2 fingers at once', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openGame(page);
  await expect(page.locator('#touch')).toBeVisible();
  await expect(page.locator('#hint')).toBeHidden();
  const start = await player(page);
  if (!start) throw new Error('No player');

  // The left thumb touches down and drags up: the move stick walks forward.
  await finger(page, '#touch', 'pointerdown', 1, 200, 600);
  await finger(page, '#touch', 'pointermove', 1, 200, 520);
  await expect(page.locator('#touch-stick')).toBeVisible();
  // At the same time, a right finger drags left to aim: the view turns left.
  await finger(page, '#touch', 'pointerdown', 2, 700, 300);
  await finger(page, '#touch', 'pointermove', 2, 600, 300);
  await expect.poll(async () => (await player(page))?.yaw).toBeGreaterThan(start.yaw + 0.1);
  await expect
    .poll(async () => {
      const now = await player(page);
      return now ? Math.hypot(now.x - start.x, now.z - start.z) : 0;
    })
    .toBeGreaterThan(1);
  await finger(page, '#touch', 'pointerup', 2, 600, 300);
  await finger(page, '#touch', 'pointerup', 1, 200, 520);
  await expect(page.locator('#touch-stick')).toBeHidden();

  // Holding Shoot fires paintballs.
  const shoot = '[data-touch="shoot"]';
  await finger(page, shoot, 'pointerdown', 3, 950, 700);
  await expect(page.locator('#view')).not.toHaveAttribute(
    'data-player-paintballs',
    String(load.mostPaintballs),
  );
  await finger(page, shoot, 'pointerup', 3, 950, 700);

  // The pause button pauses, and a tap on Resume plays on.
  await page.locator('[data-touch="pause"]').tap();
  await expect(page.locator('#view')).toHaveAttribute('data-mode', 'paused');
  await expect(page.locator('#touch')).toBeHidden();
  await page.getByRole('button', { name: 'Resume' }).tap();
  await expect(page.locator('#view')).toHaveAttribute('data-mode', 'playing');
  expect(errors).toEqual([]);
});

test('the Mortar button shows only in reach, opens the map, and Close shuts it', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openGame(page);
  const button = page.locator('[data-touch="useMortar"]');
  await expect(button).toBeHidden();
  const at = bases.red.mortar;
  await page.evaluate(([id, x, z]) => window.paintballHeroTest?.place(id, x, z), [
    playerId,
    at.x + 1.5,
    at.z,
  ] as const);
  await expect(button).toBeVisible();
  await finger(page, '[data-touch="useMortar"]', 'pointerdown', 1, 100, 500);
  await finger(page, '[data-touch="useMortar"]', 'pointerup', 1, 100, 500);
  await expect(page.getByRole('heading', { name: 'Mortar' })).toBeVisible();
  await expect(page.locator('#touch')).toBeHidden(); // The map is on top while it is open.
  await page.getByRole('button', { name: 'Close' }).tap();
  await expect(page.getByRole('heading', { name: 'Mortar' })).toBeHidden();
  await expect(page.locator('#touch')).toBeVisible();
  expect(errors).toEqual([]);
});
