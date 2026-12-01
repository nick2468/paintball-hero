// Runs the 11 AI players each frame (SPEC 11): the squad leaders' orders, and each AI
// player's brain. It holds no 3D drawing, so tests can check it.

import type { Fighter } from '../fighters';
import type { Flags } from '../flags';
import type { Score } from '../points';
import { type Decision, freshMind, type Mind, think } from './brain';
import { firstOrders, type Orders, updateOrders } from './orders';

export interface AiState {
  readonly orders: Orders;
  /** What each AI player remembers, by character id. */
  readonly minds: Readonly<Record<string, Mind>>;
}

export const firstAi: AiState = { orders: firstOrders, minds: {} };

export interface AiView {
  readonly fighters: readonly Fighter[];
  readonly flags: Flags;
  readonly score: Score;
  readonly time: number;
}

/** The squad leaders give orders, then every AI player decides what to do. */
export function aiTurn(
  view: AiView,
  state: AiState,
  seconds: number,
): { ai: AiState; decisions: ReadonlyMap<string, Decision> } {
  const orders = updateOrders(state.orders, view.score, seconds);
  const minds: Record<string, Mind> = {};
  const decisions = new Map<string, Decision>();
  for (const f of view.fighters) {
    if (f.info.isPlayer) continue;
    const world = {
      fighters: view.fighters,
      flags: view.flags,
      order: orders.order[f.info.team],
      time: view.time,
    };
    const decision = think(f, state.minds[f.info.id] ?? freshMind, world, seconds);
    decisions.set(f.info.id, decision);
    minds[f.info.id] = decision.respawn ? freshMind : decision.mind;
  }
  return { ai: { orders, minds }, decisions };
}
