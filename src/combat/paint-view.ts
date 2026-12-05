// Draws paint: paintballs in flight, the splash where one lands, and the splashes that stay
// on characters (SPEC 5.3 and 7.5). Paint is always the colour of the team that shot it.
// Paint does not stay on the ground, walls or obstacles: their splash fades away.

import * as THREE from 'three';
import { material } from '../draw/meshes';
import { palette } from '../draw/palette';
import { type TeamName, teams } from '../field/layout';
import type { BurstWeapon } from './grenades';
import type { Splash } from './health';
import type { Paintball } from './paintballs';
import type { Point3 } from './rays';

const paintballRadius = 0.035;
const mostFlying = 300;
const splashSeconds = 0.4;
const splashSize = 0.35;
/** A burst is a much bigger splash (SPEC 5.4). A mortar's is twice a grenade's (18.13). */
export const burstSizes: Readonly<Record<BurstWeapon, number>> = { grenade: 3, mortar: 6 };
const splashOnCharacterSize = 0.07;

/** Paintballs in flight: one shared mesh for each team, drawn many times. */
export class FlyingPaint {
  private readonly meshes: Record<TeamName, THREE.InstancedMesh>;
  private readonly place = new THREE.Matrix4();

  constructor(scene: THREE.Scene) {
    const ball = new THREE.SphereGeometry(paintballRadius, 8, 6);
    const make = (team: TeamName) => {
      const mesh = new THREE.InstancedMesh(ball, material(palette[team]), mostFlying);
      mesh.count = 0;
      mesh.frustumCulled = false; // The balls move all over the field.
      scene.add(mesh);
      return mesh;
    };
    this.meshes = { red: make('red'), blue: make('blue') };
  }

  show(balls: readonly Paintball[]): void {
    const counts: Record<TeamName, number> = { red: 0, blue: 0 };
    for (const ball of balls) {
      const mesh = this.meshes[ball.team];
      const i = counts[ball.team];
      if (i >= mostFlying) continue;
      this.place.makeTranslation(ball.position.x, ball.position.y, ball.position.z);
      mesh.setMatrixAt(i, this.place);
      counts[ball.team] = i + 1;
    }
    for (const team of teams) {
      this.meshes[team].count = counts[team];
      this.meshes[team].instanceMatrix.needsUpdate = true;
    }
  }
}

interface Burst {
  readonly mesh: THREE.Mesh;
  readonly size: number;
  age: number;
}

/** A quick splash of paint where a paintball lands. It grows and fades away. */
export class Splashes {
  private readonly bursts: Burst[] = [];
  private readonly shape = new THREE.SphereGeometry(1, 10, 8);

  constructor(private readonly scene: THREE.Scene) {}

  /** Adds a splash. "size" is how big it grows, in steps. */
  add(at: Point3, team: TeamName, size = splashSize): void {
    // Each splash has its own material, because each one fades on its own.
    const look = new THREE.MeshBasicMaterial({ color: palette[team], transparent: true });
    const mesh = new THREE.Mesh(this.shape, look);
    mesh.position.set(at.x, at.y, at.z);
    this.scene.add(mesh);
    this.bursts.push({ mesh, size, age: 0 });
  }

  update(seconds: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const burst = this.bursts[i];
      if (!burst) continue;
      burst.age += seconds;
      const t = burst.age / splashSeconds;
      if (t >= 1) {
        this.scene.remove(burst.mesh);
        (burst.mesh.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      burst.mesh.scale.set(
        burst.size * (0.4 + t),
        burst.size * (0.4 + t) * 0.6,
        burst.size * (0.4 + t),
      );
      (burst.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }
  }
}

/**
 * Shows the splashes on a character's model. It only rebuilds them when the paint
 * changes, which is when the character is hit, respawns or is healed.
 */
export function showPaintOn(model: THREE.Object3D, paint: readonly Splash[]): void {
  let group = model.getObjectByName('paint');
  // The paint list is never changed in place: each change makes a new list. So the same
  // list means the same paint.
  if (group && group.userData.paint === paint) return;
  if (group) model.remove(group);
  group = new THREE.Group();
  group.name = 'paint';
  group.userData.paint = paint;
  const blob = new THREE.SphereGeometry(splashOnCharacterSize, 8, 6);
  for (const s of paint) {
    const mesh = new THREE.Mesh(blob, material(palette[s.team]));
    mesh.position.set(s.x, s.y, s.z);
    mesh.scale.set(1, 0.8, 1);
    group.add(mesh);
  }
  model.add(group);
}
