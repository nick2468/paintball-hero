// The 3D characters of one game: a model for every character, and the player's own arm
// and gun. The game options can change the teams and the player's role (SPEC 18.14), so
// each new game gets a new cast, and the old one is taken away.

import * as THREE from 'three';
import type { Character } from './characters/roster';
import { addCharacters, type Models } from './characters/show';
import { buildViewmodel, type Viewmodel } from './characters/viewmodel';
import type { GameState } from './game';

export interface Cast {
  /** The player's character. */
  readonly you: Character;
  readonly models: Models;
  /** The player sees their own arm and gun. Their model shows only in the victory dance. */
  readonly viewmodel: Viewmodel;
}

/** Builds the cast for a game, and adds it to the 3D view. */
export function makeCast(game: GameState, scene: THREE.Scene, camera: THREE.Camera): Cast {
  const you = game.fighters.find((f) => f.info.isPlayer)?.info;
  if (!you) throw new Error('The teams have no player.');
  const viewmodel = buildViewmodel(you);
  camera.add(viewmodel.object);
  return { you, models: addCharacters(game.fighters, scene), viewmodel };
}

/**
 * Takes a cast out of the 3D view, and frees its shapes. Every model has shapes of its
 * own. The colours (materials) are shared, so they stay.
 */
export function removeCast(cast: Cast): void {
  const parts = [...[...cast.models.values()].map((m) => m.object), cast.viewmodel.object];
  for (const part of parts) {
    part.removeFromParent();
    part.traverse((piece) => {
      if (piece instanceof THREE.Mesh) (piece.geometry as THREE.BufferGeometry).dispose();
    });
  }
}
