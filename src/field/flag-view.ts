// Draws the 2 flags wherever they are (SPEC 9): at the top of their pole, on the back of
// the character carrying them, or lying on the ground where they were dropped.

import * as THREE from 'three';
import { solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import type { Flags } from '../flags';
import type { Point } from '../geometry';
import { base, body } from '../settings';
import { bases, type TeamName, teams } from './layout';

const cloth = { length: 1.4, height: 0.9, thickness: 0.04 };
/** The short stick a carried or dropped flag hangs from. */
const stickLength = 1.6;
const stickRadius = 0.035;
/** A carried flag rides on the carrier's back, this far behind their centre. */
const behindBack = body.radiusSteps + 0.05;

/** Where a character stands and which way they face, for flags they carry. */
export interface FlagHolder {
  readonly position: Point;
  readonly feetY: number;
  readonly yaw: number;
}

interface FlagModel {
  readonly object: THREE.Group;
  readonly stick: THREE.Mesh;
}

function buildFlag(team: TeamName): FlagModel {
  const object = new THREE.Group();
  object.name = `${team} flag`;
  // The object's origin is the top of the stick. The cloth hangs from it, sticking out to
  // the north (-z), so players coming from either base see its face.
  solid(object, new THREE.BoxGeometry(cloth.thickness, cloth.height, cloth.length), palette[team], [
    0,
    -cloth.height / 2 - 0.1,
    -cloth.length / 2,
  ]);
  const stick = solid(
    object,
    new THREE.CylinderGeometry(stickRadius, stickRadius, stickLength, 8),
    palette.flagPole,
    [0, -stickLength / 2, 0],
  );
  return { object, stick };
}

export class FlagView {
  private readonly models: Record<TeamName, FlagModel>;

  constructor(scene: THREE.Scene) {
    this.models = { red: buildFlag('red'), blue: buildFlag('blue') };
    scene.add(this.models.red.object, this.models.blue.object);
  }

  /** "holderOf" finds the character carrying a flag. */
  show(flags: Flags, holderOf: (id: string) => FlagHolder | undefined): void {
    for (const team of teams) {
      const { object, stick } = this.models[team];
      const f = flags[team];
      object.rotation.set(0, 0, 0);
      if (f.where === 'pole') {
        const pole = bases[team].flagPole;
        object.position.set(pole.x, base.flagPoleHeightSteps, pole.z);
        stick.visible = false; // The flag pole holds it.
      } else if (f.where === 'carried') {
        const holder = holderOf(f.carrierId);
        if (!holder) continue;
        // Behind the carrier: forward is (-sin yaw, -cos yaw), so behind is the opposite.
        const x = holder.position.x + Math.sin(holder.yaw) * behindBack;
        const z = holder.position.z + Math.cos(holder.yaw) * behindBack;
        object.position.set(x, holder.feetY + body.heightSteps + 0.8, z);
        object.rotation.y = holder.yaw;
        stick.visible = true;
      } else {
        // Dropped: lying on the ground, tipped over to the east.
        object.position.set(f.at.x, 0.1, f.at.z);
        object.rotation.z = -Math.PI / 2;
        stick.visible = true;
      }
    }
  }
}
