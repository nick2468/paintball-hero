// Draws the grenades in flight and on the ground (SPEC 5.4): a small round grenade in its
// team's colour. A grenade on the ground blinks faster as it gets ready to burst.

import * as THREE from 'three';
import { material, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { teams } from '../field/layout';
import { grenade } from '../settings';
import type { Grenade } from './grenades';

const radius = 0.09;
const mostGrenades = 20;

export class GrenadeView {
  private readonly pool: THREE.Group[] = [];

  constructor(scene: THREE.Scene) {
    for (let i = 0; i < mostGrenades; i++) {
      const g = new THREE.Group();
      // One body for each team colour. Only the right one shows.
      for (const team of teams) {
        const body = solid(g, new THREE.SphereGeometry(radius, 12, 10), palette[team], [
          0,
          radius,
          0,
        ]);
        body.name = team;
      }
      solid(
        g,
        new THREE.CylinderGeometry(radius * 0.35, radius * 0.35, 0.05, 8),
        palette.gunMetalDark,
        [0, radius * 2, 0],
      );
      g.visible = false;
      scene.add(g);
      this.pool.push(g);
    }
  }

  show(grenades: readonly Grenade[], time: number): void {
    this.pool.forEach((g, i) => {
      const nade = grenades[i];
      g.visible = nade !== undefined;
      if (!nade) return;
      g.position.set(nade.position.x, nade.position.y, nade.position.z);
      for (const team of teams) {
        const body = g.getObjectByName(team);
        if (body) body.visible = team === nade.team;
      }
      // Blink white on the ground, faster as the fuse runs down.
      const body = g.getObjectByName(nade.team) as THREE.Mesh | undefined;
      if (body && nade.fuseLeft !== null) {
        const speed = 2 + (grenade.fuseSeconds - nade.fuseLeft) * 4;
        const on = Math.sin(time * speed * Math.PI * 2) > 0;
        body.material = material(on ? palette.medicWhite : palette[nade.team]);
      } else if (body) {
        body.material = material(palette[nade.team]);
      }
    });
  }
}
