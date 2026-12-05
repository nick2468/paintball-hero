// Draws the mortar shots in the air (SPEC 18.13, question 19): a big paint ball in its
// team's colour flying in a high arc. There is no ring on the grass where it will land
// (James, play test, 5 December 2026).

import * as THREE from 'three';
import { solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { teams } from '../field/layout';
import { type MortarShot, shotPosition } from './mortar';

const ballRadius = 0.35;
/** Each mortar fires at most once every 3 seconds, and a shot flies 3, so 2 each is enough. */
const mostShots = 4;

export class MortarView {
  private readonly pool: THREE.Group[] = [];

  constructor(scene: THREE.Scene) {
    const ballShape = new THREE.SphereGeometry(ballRadius, 14, 10);
    for (let i = 0; i < mostShots; i++) {
      const ball = new THREE.Group();
      // One for each team colour. Only the right one shows.
      for (const team of teams) solid(ball, ballShape, palette[team], [0, 0, 0]).name = team;
      ball.visible = false;
      scene.add(ball);
      this.pool.push(ball);
    }
  }

  show(shots: readonly MortarShot[]): void {
    this.pool.forEach((ball, i) => {
      const shot = shots[i];
      ball.visible = shot !== undefined;
      if (!shot) return;
      const at = shotPosition(shot);
      ball.position.set(at.x, at.y, at.z);
      for (const team of teams) {
        const mesh = ball.getObjectByName(team);
        if (mesh) mesh.visible = team === shot.team;
      }
    });
  }
}
