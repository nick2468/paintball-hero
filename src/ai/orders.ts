// The squad leaders' orders (SPEC 11.1). Each squad leader checks the score every 5
// seconds: Defend if their team has fewer points than the other team, otherwise Attack.
// Teammates follow their squad leader's order. When the player is the squad leader, the
// player gives their team's order with the O key instead (James, SPEC 18.14).

import type { Fighter } from '../fighters';
import { teams, type TeamName } from '../field/layout';
import { type Order, orderFor, type Score } from '../points';
import { ai } from '../settings';

export interface Orders {
  readonly order: Readonly<Record<TeamName, Order>>;
  /** Seconds until the squad leaders check the score again. */
  readonly checkIn: number;
}

export const firstOrders: Orders = {
  order: { red: 'attack', blue: 'attack' },
  checkIn: ai.orderCheckSeconds,
};

/** The team whose squad leader is the player, or null (SPEC 18.14). */
export function teamLedByPlayer(fighters: readonly Fighter[]): TeamName | null {
  const player = fighters.find((f) => f.info.isPlayer);
  return player?.info.role === 'squadLeader' ? player.info.team : null;
}

/**
 * Counts down to the next check. On a check, each AI squad leader gives the order for the
 * score now. A team led by the player keeps the player's order.
 */
export function updateOrders(
  orders: Orders,
  score: Score,
  seconds: number,
  ledByPlayer: TeamName | null,
): Orders {
  const checkIn = orders.checkIn - seconds;
  if (checkIn > 0) return { ...orders, checkIn };
  const order = { ...orders.order };
  for (const team of teams) if (team !== ledByPlayer) order[team] = orderFor(team, score);
  return { order, checkIn: checkIn + ai.orderCheckSeconds };
}

/** The player as squad leader switches their team between Attack and Defend. */
export function switchOrder(orders: Orders, team: TeamName): Orders {
  const now = orders.order[team];
  return { ...orders, order: { ...orders.order, [team]: now === 'attack' ? 'defend' : 'attack' } };
}
