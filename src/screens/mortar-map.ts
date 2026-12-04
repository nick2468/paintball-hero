// The mortar's map (SPEC 18.13). The player stands at their team's mortar and presses E
// (or the Mortar button on a touch screen). The map opens over the 3D view, and a click or
// tap on the field fires the mortar there. The map stays open, counting down the load, so
// the player can fire again (James, play test). E again, or Close, shuts it.
// While it is open, the game goes on and the player stands still.

import { seenByTeam } from '../ai/team-sight';
import { isLoaded, loadSecondsLeft } from '../combat/mortar';
import { fighter, type GameState } from '../game';
import { canUseMortar } from '../game-steps';
import type { Point } from '../geometry';
import { drawMap, fieldSpotAt, mapHeightPixels, mapWidthPixels } from './map-drawing';
import { byId, onClick, overlay } from './page';

/** What the map means for the player's input this frame (src/player-input.ts). */
export interface MortarMapNow {
  readonly mapOpen: boolean;
  /** The spot picked this frame, which fires the mortar, or null. */
  readonly spot: Point | null;
}

export interface MortarMap {
  /** E or the Mortar button: opens the map in reach, or shuts it. */
  toggle(game: GameState, playerId: string): void;
  /** Each frame while playing: draws the map, and gives the spot picked, if any. */
  frame(game: GameState, playerId: string): MortarMapNow;
  close(): void;
  isOpen(): boolean;
}

/** The message for E pressed before the mortar has loaded (SPEC 18.13). */
export function loadingMessage(seconds: number): string {
  return `Mortar loading ${seconds}s`;
}

export function makeMortarMap(on: {
  opened: () => void;
  message: (text: string) => void;
}): MortarMap {
  const screen = overlay('mortar-map');
  const canvas = byId<HTMLCanvasElement>('mortar-canvas');
  const loadText = byId('mortar-load');
  canvas.width = mapWidthPixels;
  canvas.height = mapHeightPixels;
  const ctx = canvas.getContext('2d');
  let picked: Point | null = null;
  let loaded = false;

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (loaded) picked = fieldSpotAt(canvas, event.clientX, event.clientY);
  });
  onClick('mortar-close', () => screen.hide());

  return {
    toggle(game, playerId) {
      if (screen.shown()) return screen.hide();
      const me = fighter(game, playerId);
      if (!canUseMortar(me, game.flags)) return;
      if (!isLoaded(game.mortars.loads, me.info.team)) {
        on.message(loadingMessage(loadSecondsLeft(game.mortars.loads, me.info.team)));
      }
      picked = null;
      screen.show();
      on.opened();
    },
    frame(game, playerId) {
      const me = fighter(game, playerId);
      if (!screen.shown()) return { mapOpen: false, spot: null };
      if (!canUseMortar(me, game.flags)) {
        screen.hide();
        return { mapOpen: false, spot: null };
      }
      const team = me.info.team;
      loaded = isLoaded(game.mortars.loads, team);
      loadText.textContent = loaded
        ? 'Loaded: click or tap a spot to fire'
        : `Loading: ${loadSecondsLeft(game.mortars.loads, team)}s`;
      if (ctx) {
        drawMap(ctx, {
          team,
          teammates: game.fighters
            .filter((f) => f.info.team === team)
            .map((f) => ({ at: f.mover.position, isPlayer: f.info.id === playerId })),
          enemies: seenByTeam(team, game.fighters).map((f) => f.mover.position),
        });
      }
      // It fires, and the map stays open, counting down the load (James, play test).
      const spot = picked;
      picked = null;
      return { mapOpen: true, spot };
    },
    close: () => screen.hide(),
    isOpen: () => screen.shown(),
  };
}
