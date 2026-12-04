// Helpers for the browser tests. They exist only on the dev server (npm run dev), never in
// the finished game (npm run build).

import { clearBest } from './best-score';
import type { TeamName } from './field/layout';
import type { Fighter, GameState } from './game';
import { isHidden } from './hiding';
import { game } from './settings';
import { browserStore } from './storage';

export interface TestHooks {
  /** Each character's id, team, position, facing, health, frozen state, and if a bush hides them. */
  characters(): {
    id: string;
    team: TeamName;
    x: number;
    z: number;
    /** Which way they face: 0 is north. */
    yaw: number;
    health: number;
    frozen: boolean;
    hidden: boolean;
  }[];
  /** Moves a character to a spot. */
  place(id: string, x: number, z: number): void;
  /** Hits a character with a paintball from a team, as if it had flown into them. */
  hit(id: string, team: TeamName): void;
  /** Shows a HUD message. */
  message(text: string): void;
  /** Switches the AI players on or off. Off, they stand still. */
  setAiPlayers(on: boolean): void;
  /** Game seconds since the start. */
  time(): number;
  /** Makes a character crouch, or stand up. */
  setCrouching(id: string, on: boolean): void;
  /** Moves the game clock on, so the game ends in this many seconds. */
  endIn(seconds: number): void;
  /** Forgets the best score, so each test starts the same (SPEC 18.8). */
  clearBestScore(): void;
}

declare global {
  interface Window {
    paintballHeroTest?: TestHooks;
  }
}

/**
 * Writes what the browser tests read about the player onto the view, each frame. Unlike
 * the hooks below, this runs in the finished game too: it is only a few page attributes.
 */
export function showTestData(view: HTMLElement, mode: string, player: Fighter): void {
  view.dataset.mode = mode;
  view.dataset.playerX = player.mover.position.x.toFixed(2);
  view.dataset.playerZ = player.mover.position.z.toFixed(2);
  view.dataset.playerHealth = String(player.status.health);
  view.dataset.playerPaintballs = String(player.load.paintballs);
}

export function addTestHooks(
  get: () => GameState,
  set: (state: GameState) => void,
  hit: (id: string, team: TeamName) => void,
  message: (text: string) => void,
  setAiPlayers: (on: boolean) => void,
): void {
  if (!import.meta.env.DEV) return;
  window.paintballHeroTest = {
    characters: () =>
      get().fighters.map((f) => ({
        id: f.info.id,
        team: f.info.team,
        x: f.mover.position.x,
        z: f.mover.position.z,
        yaw: f.yaw,
        health: f.status.health,
        frozen: f.status.frozen,
        hidden: isHidden(f.mover.position, f.gaveAwayIn),
      })),
    place(id, x, z) {
      const state = get();
      set({
        ...state,
        fighters: state.fighters.map((f) =>
          f.info.id === id ? { ...f, mover: { ...f.mover, position: { x, z } } } : f,
        ),
      });
    },
    hit,
    message,
    setAiPlayers,
    time: () => get().time,
    setCrouching(id, on) {
      const state = get();
      set({
        ...state,
        fighters: state.fighters.map((f) => (f.info.id === id ? { ...f, crouching: on } : f)),
      });
    },
    endIn(seconds) {
      set({ ...get(), time: game.timeLimitSeconds - seconds });
    },
    clearBestScore: () => clearBest(browserStore()),
  };
}
