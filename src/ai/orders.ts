// The squad leaders' orders (SPEC 11.1). Each squad leader checks the score every 5
// seconds: Defend if their team has fewer points than the other team, otherwise Attack.
// Teammates follow their squad leader's order.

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

/** Counts down to the next check. On a check, each squad leader gives the order for the score now. */
export function updateOrders(orders: Orders, score: Score, seconds: number): Orders {
  const checkIn = orders.checkIn - seconds;
  if (checkIn > 0) return { ...orders, checkIn };
  const order = { ...orders.order };
  for (const team of teams) order[team] = orderFor(team, score);
  return { order, checkIn: checkIn + ai.orderCheckSeconds };
}
