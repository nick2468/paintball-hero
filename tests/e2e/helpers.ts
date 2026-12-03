// Helpers shared by the browser tests.

import { expect, type Page } from '@playwright/test';
import { playerId } from '../../src/characters/roster';
import { hitsToFreeze } from '../../src/combat/health';

/** Collects page errors, so each test can check there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** Opens the start screen, and waits until the game is ready for clicks. */
export async function openStart(page: Page, address = '/') {
  await page.goto(address);
  const view = page.locator('#view');
  await expect(view).toHaveAttribute('data-view', 'ready');
  return view;
}

/**
 * Opens the game and clicks Play on the start screen. Most tests check the player's own
 * actions, so the AI players are switched off and stand still, unless "aiPlayers" is true.
 */
export async function openGame(page: Page, aiPlayers = false, address = '/') {
  const view = await openStart(page, address);
  await page.evaluate((on) => window.paintballHeroTest?.setAiPlayers(on), aiPlayers);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(view).toHaveAttribute('data-mode', 'playing');
  return view;
}

/** Hits the player with blue paintballs, all in one go. */
export async function hitPlayer(page: Page, hits: number) {
  await page.evaluate(
    ({ n, id }) => {
      for (let i = 0; i < n; i++) window.paintballHeroTest?.hit(id, 'blue');
    },
    { n: hits, id: playerId },
  );
}

/** Freezes a blue player with red paintballs, all in one go. */
export async function freezeBlue(page: Page, id: string) {
  await page.evaluate(
    ({ n, id }) => {
      for (let i = 0; i < n; i++) window.paintballHeroTest?.hit(id, 'red');
    },
    { n: hitsToFreeze(), id },
  );
}
