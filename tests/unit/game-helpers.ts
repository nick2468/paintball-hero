// Small helpers for the unit tests that set up a game by hand.

import type { Fighter } from '../../src/fighters';
import type { GameState } from '../../src/game';

/** Changes one character. */
export function change(state: GameState, id: string, how: (f: Fighter) => Fighter): GameState {
  return { ...state, fighters: state.fighters.map((f) => (f.info.id === id ? how(f) : f)) };
}

/** Stands a character on the grass at a spot, facing the same way, or "yaw" if given. */
export function place(state: GameState, id: string, x: number, z: number, yaw?: number): GameState {
  return change(state, id, (f) => ({
    ...f,
    mover: { ...f.mover, position: { x, z }, feetY: 0 },
    yaw: yaw ?? f.yaw,
  }));
}
