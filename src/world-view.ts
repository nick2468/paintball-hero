// Draws the things in the field that move, other than the characters: paintballs in the
// air, paint splashes, the flags, grenades and mortar shots. src/main.ts calls it each
// frame.

import type * as THREE from 'three';
import { GrenadeView } from './combat/grenade-view';
import { MortarView } from './combat/mortar-view';
import { FlyingPaint, Splashes } from './combat/paint-view';
import { FlagView } from './field/flag-view';
import type { GameState } from './game';

export interface WorldView {
  readonly splashes: Splashes;
  /** Draws this frame. */
  show(game: GameState, seconds: number): void;
}

export function makeWorldView(scene: THREE.Scene): WorldView {
  const flyingPaint = new FlyingPaint(scene);
  const splashes = new Splashes(scene);
  const flagView = new FlagView(scene);
  const grenadeView = new GrenadeView(scene);
  const mortarView = new MortarView(scene);
  return {
    splashes,
    show(game, seconds) {
      flyingPaint.show(game.paintballs);
      grenadeView.show(game.grenades, game.time);
      mortarView.show(game.mortars.shots);
      flagView.show(game.flags, (id) => {
        const holder = game.fighters.find((f) => f.info.id === id);
        return (
          holder && { position: holder.mover.position, feetY: holder.mover.feetY, yaw: holder.yaw }
        );
      });
      splashes.update(seconds);
    },
  };
}
