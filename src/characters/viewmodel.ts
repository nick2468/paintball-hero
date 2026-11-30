// The player's own arm and sub-machine gun, in the lower right of the view (SPEC 13.1).
// Use the "view when playing" box in docs/paintball-hero.pdf and
// docs/mockups/game-screen.svg as the guide: the gun points straight ahead, held by a
// red-sleeved arm that reaches in from the lower left.

import * as THREE from 'three';
import { limb, noShadows } from '../draw/meshes';
import { palette } from '../draw/palette';
import { buildGun, type GunModel } from './guns';
import type { Character } from './roster';

/** Where the gun sits in front of the camera: right, down and forward. */
const gunAt: THREE.Vector3Tuple = [0.15, -0.11, -0.5];
/** The gun is drawn smaller than life, so it does not fill the view. */
const gunScale = 0.6;
/** Turns the gun a little, so it points to the middle of the view. */
const gunTurn = { y: 0.06, x: 0.03 };
const sleeveThickness = 0.07;
/** Where the arm comes in from, below the lower left of the view. */
const shoulderAt = new THREE.Vector3(-0.12, -0.55, -0.25);
/** Where the hand holds the gun, from the gun's origin: under the front of the body. */
const handOnGun = new THREE.Vector3(0, -0.07, -0.16);

export interface Viewmodel {
  readonly object: THREE.Group;
  readonly gun: GunModel;
}

export function buildViewmodel(player: Character): Viewmodel {
  const group = new THREE.Group();
  group.name = 'viewmodel';
  const team = palette[player.team];

  const gun = buildGun(player.gun, team);
  gun.object.position.set(...gunAt);
  gun.object.rotation.set(gunTurn.x, gunTurn.y, 0);
  gun.object.scale.setScalar(gunScale);
  gun.setPaintballs(player.load.paintballs);
  group.add(gun.object);

  // The sleeve runs from the shoulder to the hand on the gun.
  gun.object.updateMatrixWorld();
  const hand = gun.object.localToWorld(handOnGun.clone());
  limb(group, shoulderAt, hand, sleeveThickness, team, {
    radius: 0.05,
    colour: palette.bootsAndGloves,
  });

  // The arm and gun belong to the camera, so they must not cast shadows on the field.
  noShadows(group);
  return { object: group, gun };
}
