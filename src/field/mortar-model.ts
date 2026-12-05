// The paint mortar's model (SPEC 18.13). James asked for it to look like a real mortar:
// a round base plate on the ground, a long thin tube pointing up towards No Man's Land,
// and two legs (a bipod) holding the tube, with a sight for aiming. A stripe in the team
// colour near the top shows whose mortar it is. The tube's mouth is at the mortar's spot
// and height, where the shot starts (src/combat/mortar.ts).

import * as THREE from 'three';
import { rod, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { mortar } from '../settings';
import { bases, type TeamName, towardsNoMansLand } from './layout';

/** Sizes in steps. "back" is how far behind the mouth, away from No Man's Land. */
const plate = { radius: 0.32, height: 0.08, back: 0.3 };
const tube = { radius: 0.085, mouthRing: 0.105, bottomHeight: 0.14 };
const stripe = { length: 0.12, fromMouth: 0.12 };
/** Where the bipod holds the tube: this far up the tube, from the bottom. */
const collarAlongTube = 0.62;
const legs = { radius: 0.025, forward: 0.35, apart: 0.34, footSize: 0.08 };
/** The bar between the legs, this far up them, and the screw from it to the collar. */
const crossBarUp = 0.4;
const sight = { size: 0.09, out: 0.13 };

/** Builds one team's mortar and adds it to the group. */
export function buildMortar(parent: THREE.Object3D, team: TeamName): void {
  const model = new THREE.Group();
  const at = bases[team].mortar;
  model.position.set(at.x, 0, at.z);
  // The model is built facing +x. Blue's faces the other way, towards No Man's Land.
  if (towardsNoMansLand(team) < 0) model.rotation.y = Math.PI;
  parent.add(model);

  // The base plate, and a ball joint where the tube sits on it.
  const plateShape = new THREE.CylinderGeometry(
    plate.radius,
    plate.radius * 1.08,
    plate.height,
    24,
  );
  solid(model, plateShape, palette.gunMetalDark, [-plate.back, plate.height / 2, 0]);
  const bottom = new THREE.Vector3(-plate.back, tube.bottomHeight, 0);
  const ball = new THREE.SphereGeometry(tube.radius * 1.3, 12, 10);
  solid(model, ball, palette.gunMetal, bottom.toArray());

  // The tube, from the base plate up to its mouth.
  const mouth = new THREE.Vector3(0, mortar.heightSteps, 0);
  rod(model, bottom, mouth, tube.radius, palette.mortarGreen);
  const along = (fraction: number) => bottom.clone().lerp(mouth, fraction);
  const length = bottom.distanceTo(mouth);
  const stripeEnd = along(1 - stripe.fromMouth / length);
  const stripeStart = along(1 - (stripe.fromMouth + stripe.length) / length);
  rod(model, stripeStart, stripeEnd, tube.radius * 1.12, palette[team]);
  rod(model, along(1 - 0.04 / length), mouth, tube.mouthRing, palette.mortarGreenDark);

  // The bipod: a collar on the tube, two legs to the ground, a bar between them, and the
  // screw that sets how high the tube points.
  const collar = along(collarAlongTube);
  rod(
    model,
    along(collarAlongTube - 0.05),
    along(collarAlongTube + 0.05),
    tube.radius * 1.35,
    palette.gunMetal,
  );
  for (const side of [-1, 1]) {
    const foot = new THREE.Vector3(legs.forward, 0, (side * legs.apart) / 2);
    rod(model, collar, foot, legs.radius, palette.mortarGreenDark);
    const footShape = new THREE.BoxGeometry(legs.footSize, legs.footSize / 2, legs.footSize);
    solid(model, footShape, palette.gunMetalDark, [foot.x, legs.footSize / 4, foot.z]);
  }
  const barLeft = collar
    .clone()
    .lerp(new THREE.Vector3(legs.forward, 0, -legs.apart / 2), 1 - crossBarUp);
  const barRight = collar
    .clone()
    .lerp(new THREE.Vector3(legs.forward, 0, legs.apart / 2), 1 - crossBarUp);
  rod(model, barLeft, barRight, legs.radius, palette.gunMetal);
  rod(model, barLeft.clone().lerp(barRight, 0.5), collar, legs.radius * 1.2, palette.gunMetal);

  // The sight, on the left of the collar, with a little glass lens.
  const sightAt = collar.clone().add(new THREE.Vector3(0, sight.size, -sight.out));
  const box = new THREE.BoxGeometry(sight.size, sight.size, sight.size * 0.8);
  solid(model, box, palette.gunMetalDark, sightAt.toArray());
  const lens = new THREE.CylinderGeometry(sight.size * 0.3, sight.size * 0.3, 0.02, 10);
  const glass = solid(model, lens, palette.sightGlass, [
    sightAt.x - sight.size / 2,
    sightAt.y,
    sightAt.z,
  ]);
  glass.rotation.z = Math.PI / 2;
}
