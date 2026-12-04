// Draws the mortar shots in the air (SPEC 18.13, question 19): a big paint ball in its
// team's colour flying in a high arc, and a ring in the team colour on the grass where it
// will land, 6 steps from the middle, so players can run.

import * as THREE from 'three';
import { groundMark, markHeight, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { teams } from '../field/layout';
import { mortar } from '../settings';
import { type MortarShot, shotPosition } from './mortar';

const ballRadius = 0.35;
const ringWidth = 0.3;
/** Each mortar fires at most once every 10 seconds, and a shot flies 3, so 1 each is enough. */
const mostShots = 4;

interface ShotParts {
  readonly ball: THREE.Group;
  readonly ring: THREE.Group;
}

export class MortarView {
  private readonly pool: ShotParts[] = [];

  constructor(scene: THREE.Scene) {
    const ballShape = new THREE.SphereGeometry(ballRadius, 14, 10);
    const ringShape = new THREE.RingGeometry(mortar.nearSteps - ringWidth, mortar.nearSteps, 48);
    for (let i = 0; i < mostShots; i++) {
      const ball = new THREE.Group();
      const ring = new THREE.Group();
      // One of each for each team colour. Only the right one shows.
      for (const team of teams) {
        solid(ball, ballShape, palette[team], [0, 0, 0]).name = team;
        groundMark(ring, ringShape, palette[team], 0, 0, markHeight.circle).name = team;
      }
      ball.visible = false;
      ring.visible = false;
      scene.add(ball, ring);
      this.pool.push({ ball, ring });
    }
  }

  show(shots: readonly MortarShot[]): void {
    this.pool.forEach(({ ball, ring }, i) => {
      const shot = shots[i];
      ball.visible = shot !== undefined;
      ring.visible = shot !== undefined;
      if (!shot) return;
      const at = shotPosition(shot);
      ball.position.set(at.x, at.y, at.z);
      ring.position.set(shot.to.x, 0, shot.to.z);
      for (const part of [ball, ring]) {
        for (const team of teams) {
          const mesh = part.getObjectByName(team);
          if (mesh) mesh.visible = team === shot.team;
        }
      }
    });
  }
}
