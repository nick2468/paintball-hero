// Runs the 11 AI players each frame (SPEC 11): the squad leaders' orders, and each AI
// player's brain. It holds no 3D drawing, so tests can check it.

import type { Fighter } from '../fighters';
import type { Mortars } from '../game-steps';
import type { TeamName } from '../field/layout';
import type { Flags } from '../flags';
import type { Score } from '../points';
import { type Decision, freshMind, type Mind, think } from './brain';
import { firstOrders, type Orders, teamLedByPlayer, updateOrders } from './orders';
import { gathering, updateWave, type Wave } from './waves';

export interface AiState {
  readonly orders: Orders;
  /** What each AI player remembers, by character id. */
  readonly minds: Readonly<Record<string, Mind>>;
  /** Each team's attackers, gathering or going for the flag together (James, play test). */
  readonly waves: Readonly<Record<TeamName, Wave>>;
}

export const firstAi: AiState = {
  orders: firstOrders,
  minds: {},
  waves: { red: gathering, blue: gathering },
};

/** A team's AI attackers: the AI players who went for the enemy flag, or gathered to. */
function attackersOf(team: TeamName, view: AiView, state: AiState) {
  return view.fighters
    .filter((f) => {
      const reason = state.minds[f.info.id]?.reason;
      return f.info.team === team && (reason === 'attack' || reason === 'gather');
    })
    .map((f) => ({ id: f.info.id, position: f.mover.position, frozen: f.status.frozen }));
}

export interface AiView {
  readonly fighters: readonly Fighter[];
  readonly flags: Flags;
  readonly score: Score;
  readonly time: number;
  /** Seconds each character has stood in the enemy flag circle, in a row (SPEC 9.1). */
  readonly pickUpSeconds: Readonly<Record<string, number>>;
  /** The mortars: how long until loaded, and whose soldier was sent away (SPEC 18.13). */
  readonly mortars: Mortars;
}

/** The squad leaders give orders, then every AI player decides what to do. */
export function aiTurn(
  view: AiView,
  state: AiState,
  seconds: number,
): { ai: AiState; decisions: ReadonlyMap<string, Decision> } {
  const orders = updateOrders(state.orders, view.score, seconds, teamLedByPlayer(view.fighters));
  const waves = {
    red: updateWave(state.waves.red, 'red', attackersOf('red', view, state), seconds),
    blue: updateWave(state.waves.blue, 'blue', attackersOf('blue', view, state), seconds),
  };
  const minds: Record<string, Mind> = {};
  const decisions = new Map<string, Decision>();
  for (const f of view.fighters) {
    if (f.info.isPlayer) continue;
    const world = {
      fighters: view.fighters,
      flags: view.flags,
      order: orders.order[f.info.team],
      time: view.time,
      gathering: !waves[f.info.team].going,
      pickUpSeconds: view.pickUpSeconds,
      mortars: view.mortars,
    };
    const decision = think(f, state.minds[f.info.id] ?? freshMind, world, seconds);
    decisions.set(f.info.id, decision);
    minds[f.info.id] = decision.respawn ? freshMind : decision.mind;
  }
  return { ai: { orders, minds, waves }, decisions };
}
