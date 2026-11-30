// The 4 paintball guns (SPEC 5.1), built from simple shapes. Use docs/mockups/guns.svg as
// the guide. Every gun has a see-through tube that shows exactly as many paintballs as
// the character has. Paintballs are the team's colour, because paint splashes in the
// colour of the team that shot it (SPEC 7.5).
//
// A gun points forward along -z, with up along +y. Its origin is where the hand holds it.

import * as THREE from 'three';
import { load } from '../settings';
import { material, shade, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import type { GunName } from './roster';

/** The tube that holds the paintballs. */
interface TubeShape {
  /** "down" hangs under the gun. "along" lies along the top of the gun. */
  readonly direction: 'down' | 'along';
  readonly length: number;
  readonly width: number;
  /** How many paintballs sit side by side across the tube. */
  readonly across: number;
  /** Where the middle of the tube is, from the hand. */
  readonly at: THREE.Vector3Tuple;
}

/** The shape of one gun, in steps. */
interface GunShape {
  readonly body: { readonly width: number; readonly height: number; readonly length: number };
  readonly barrelLength: number;
  readonly barrelWidth: number;
  /** A segmented cover round the back of the barrel, like James's drawing. */
  readonly shroudLength: number;
  readonly woodStockLength: number;
  readonly metalStockLength: number;
  readonly bipod: boolean;
  readonly tube: TubeShape;
}

const shapes: Readonly<Record<GunName, GunShape>> = {
  pistol: {
    body: { width: 0.05, height: 0.08, length: 0.26 },
    barrelLength: 0.04,
    barrelWidth: 0.03,
    shroudLength: 0,
    woodStockLength: 0,
    metalStockLength: 0,
    bipod: false,
    tube: { direction: 'down', length: 0.16, width: 0.05, across: 2, at: [0, -0.1, 0.07] },
  },
  subMachineGun: {
    body: { width: 0.08, height: 0.1, length: 0.45 },
    barrelLength: 0.22,
    barrelWidth: 0.035,
    shroudLength: 0.26,
    woodStockLength: 0,
    metalStockLength: 0.18,
    bipod: false,
    tube: { direction: 'down', length: 0.34, width: 0.09, across: 2, at: [0, -0.22, 0.06] },
  },
  rifle: {
    body: { width: 0.07, height: 0.09, length: 0.4 },
    barrelLength: 0.62,
    barrelWidth: 0.03,
    shroudLength: 0,
    woodStockLength: 0.32,
    metalStockLength: 0,
    bipod: false,
    tube: { direction: 'down', length: 0.26, width: 0.07, across: 2, at: [0, -0.18, -0.12] },
  },
  machineGun: {
    body: { width: 0.12, height: 0.14, length: 0.55 },
    barrelLength: 0.48,
    barrelWidth: 0.045,
    shroudLength: 0.3,
    woodStockLength: 0,
    metalStockLength: 0.22,
    bipod: true,
    tube: { direction: 'along', length: 0.4, width: 0.12, across: 3, at: [0, 0.14, 0.02] },
  },
};

const tubeOpacity = 0.35;
const shroudRings = 7;

/** A gun model, and a way to show how many paintballs are left. */
export interface GunModel {
  readonly object: THREE.Group;
  /** Shows this many paintballs in the tube (0 to the most a character can carry). */
  setPaintballs(count: number): void;
}

/** Builds the tube and the paintballs inside it. Full tubes fill from the far end. */
function buildTube(parent: THREE.Object3D, tube: TubeShape, paint: string): THREE.InstancedMesh {
  const capacity = load.mostPaintballs;
  const rows = Math.ceil(capacity / tube.across);
  const spacing = tube.length / rows;
  const radius = (Math.min(spacing, tube.width / tube.across) / 2) * 0.9;
  const down = tube.direction === 'down';

  const glass = new THREE.CylinderGeometry(tube.width / 2, tube.width / 2, tube.length, 16);
  const tubeMesh = new THREE.Mesh(glass, material(palette.tubeGlass, { opacity: tubeOpacity }));
  tubeMesh.position.set(...tube.at);
  if (!down) tubeMesh.rotation.x = Math.PI / 2; // Lie the tube along the gun.
  parent.add(tubeMesh);

  const balls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(radius, 8, 6),
    material(paint),
    capacity,
  );
  balls.castShadow = true;
  const place = new THREE.Matrix4();
  const lane = tube.width / tube.across;
  for (let i = 0; i < capacity; i++) {
    const row = Math.floor(i / tube.across);
    const col = i % tube.across;
    // Row 0 is the far end: the bottom of a hanging tube, or the back of a lying tube.
    const along = tube.length / 2 - spacing * (row + 0.5);
    const side = (col - (tube.across - 1) / 2) * lane;
    const [x, y, z] = tube.at;
    if (down) place.makeTranslation(x + side, y - along, z);
    else place.makeTranslation(x + side, y, z + along);
    balls.setMatrixAt(i, place);
  }
  parent.add(balls);
  return balls;
}

export function buildGun(name: GunName, teamColour: string): GunModel {
  const s = shapes[name];
  const group = new THREE.Group();
  group.name = `gun ${name}`;
  const { width, height, length } = s.body;
  const front = -length / 2;

  // Body, a light strip along the top, and a team stripe along the side.
  solid(group, new THREE.BoxGeometry(width, height, length), palette.gunMetal, [0, 0, 0]);
  solid(group, new THREE.BoxGeometry(width * 1.02, height * 0.15, length), palette.gunMetalLight, [
    0,
    height * 0.45,
    0,
  ]);
  solid(group, new THREE.BoxGeometry(width * 1.04, height * 0.12, length * 0.9), teamColour, [
    0,
    -height * 0.25,
    0,
  ]);

  // Shroud: a segmented cover in front of the body.
  let barrelStart = front;
  if (s.shroudLength > 0) {
    const ring = new THREE.BoxGeometry(width * 0.85, height * 0.75, s.shroudLength / shroudRings);
    for (let i = 0; i < shroudRings; i++) {
      const colour = i % 2 === 0 ? palette.gunMetalLight : palette.gunMetalDark;
      solid(group, ring, colour, [0, 0, front - (s.shroudLength / shroudRings) * (i + 0.5)]);
    }
    barrelStart = front - s.shroudLength;
  }

  // Barrel and a dark tip.
  const barrel = new THREE.CylinderGeometry(
    s.barrelWidth / 2,
    s.barrelWidth / 2,
    s.barrelLength,
    12,
  );
  const b = solid(group, barrel, palette.gunMetalDark, [0, 0, barrelStart - s.barrelLength / 2]);
  b.rotation.x = Math.PI / 2;
  const tip = new THREE.CylinderGeometry(s.barrelWidth * 0.7, s.barrelWidth * 0.7, 0.03, 12);
  const t = solid(group, tip, shade(palette.gunMetalDark, 0.6), [
    0,
    0,
    barrelStart - s.barrelLength,
  ]);
  t.rotation.x = Math.PI / 2;

  // Stock at the back: wood for the rifle, metal for the others.
  if (s.woodStockLength > 0) {
    const stock = new THREE.BoxGeometry(width * 0.9, height * 1.6, s.woodStockLength);
    solid(group, stock, palette.gunWood, [0, -height * 0.3, length / 2 + s.woodStockLength / 2]);
  }
  if (s.metalStockLength > 0) {
    const stock = new THREE.BoxGeometry(width * 0.5, height * 0.9, s.metalStockLength);
    solid(group, stock, palette.gunMetalDark, [
      0,
      -height * 0.1,
      length / 2 + s.metalStockLength / 2,
    ]);
  }

  // Trigger guard and grip.
  solid(
    group,
    new THREE.BoxGeometry(width * 0.4, height * 0.5, length * 0.2),
    palette.gunMetalDark,
    [0, -height * 0.7, 0],
  );

  // Bipod legs, folded forward under the barrel.
  if (s.bipod) {
    const leg = new THREE.BoxGeometry(0.015, 0.22, 0.015);
    for (const side of [-1, 1]) {
      const l = solid(group, leg, palette.gunMetalDark, [side * 0.04, -0.09, barrelStart - 0.25]);
      l.rotation.z = side * 0.35;
    }
  }

  const balls = buildTube(group, s.tube, teamColour);
  return {
    object: group,
    setPaintballs(count) {
      balls.count = Math.max(0, Math.min(Math.round(count), load.mostPaintballs));
    },
  };
}
