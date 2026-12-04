// Flag poles, flags, flag circles, ammo boxes, grenade boxes, paint mortars and spawn
// point marks (SPEC 4.3, 4.4, 18.3 and 18.13).

import * as THREE from 'three';
import type { Point } from '../geometry';
import { base, mortar } from '../settings';
import { type Base, bases, flagCircleRadius, towardsNoMansLand } from './layout';
import { groundMark, markHeight, solid } from '../draw/meshes';
import { palette } from '../draw/palette';

const poleRadius = 0.08;
const circleLineWidth = 0.25;
const circleFillOpacity = 0.2;
const boxSize = { x: 1, y: 0.6, z: 0.7 };
const lidHeight = 0.12;
const grenadeMarkRadius = 0.16;
const spawnLineWidth = 0.2;
const plateHeight = 0.15;
const tubeRadius = 0.28;
const tubeTiltDegrees = 35;

/** The flag pole. The flag itself moves, so src/field/flag-view.ts draws it. */
function buildFlagPole(parent: THREE.Object3D, b: Base): void {
  const { x, z } = b.flagPole;
  const height = base.flagPoleHeightSteps;
  solid(parent, new THREE.CylinderGeometry(poleRadius, poleRadius, height, 12), palette.flagPole, [
    x,
    height / 2,
    z,
  ]);
  solid(parent, new THREE.SphereGeometry(poleRadius * 1.8, 12, 8), palette.flagPole, [
    x,
    height,
    z,
  ]);
}

function buildFlagCircle(parent: THREE.Object3D, centre: Point, colour: string): void {
  const r = flagCircleRadius;
  groundMark(parent, new THREE.CircleGeometry(r, 48), colour, centre.x, centre.z, markHeight.tint, {
    opacity: circleFillOpacity,
  });
  const ring = new THREE.RingGeometry(r - circleLineWidth, r, 48);
  groundMark(parent, ring, colour, centre.x, centre.z, markHeight.circle);
}

/** A box with a lid: the ammo box and the grenade box share this shape. */
function buildBox(parent: THREE.Object3D, at: Point, colour: string, lidColour: string): void {
  const box = new THREE.BoxGeometry(boxSize.x, boxSize.y, boxSize.z);
  solid(parent, box, colour, [at.x, boxSize.y / 2, at.z]);
  const lid = new THREE.BoxGeometry(boxSize.x + 0.05, lidHeight, boxSize.z + 0.05);
  solid(parent, lid, lidColour, [at.x, boxSize.y + lidHeight / 2, at.z]);
}

/** The grenade box: a crate in the team colour, with a grenade picture on the lid. */
function buildGrenadeBox(parent: THREE.Object3D, at: Point, colour: string): void {
  buildBox(parent, at, colour, colour);
  const top = boxSize.y + lidHeight;
  const ball = new THREE.SphereGeometry(grenadeMarkRadius, 12, 8);
  solid(parent, ball, palette.grenadeMark, [at.x, top + grenadeMarkRadius * 0.5, at.z]);
  const pin = new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8);
  solid(parent, pin, palette.grenadeMark, [at.x, top + grenadeMarkRadius * 1.6, at.z]);
}

/**
 * The paint mortar (SPEC 18.13): a short, wide tube in the team colour, tilted up towards
 * No Man's Land, on a dark base plate. Its mouth is at the mortar's height.
 */
function buildMortar(parent: THREE.Object3D, b: Base, colour: string): void {
  const { x, z } = b.mortar;
  const size = mortar.sizeSteps;
  const plate = new THREE.BoxGeometry(size, plateHeight, size);
  solid(parent, plate, palette.gunMetalDark, [x, plateHeight / 2, z]);
  const tilt = (tubeTiltDegrees * Math.PI) / 180;
  const length = (mortar.heightSteps - plateHeight) / Math.cos(tilt);
  const tube = new THREE.CylinderGeometry(tubeRadius, tubeRadius * 1.15, length, 16);
  const lean = towardsNoMansLand(b.team) * (length / 2) * Math.sin(tilt);
  const middle = plateHeight + (mortar.heightSteps - plateHeight) / 2;
  const mesh = solid(parent, tube, colour, [x + lean, middle, z]);
  mesh.rotation.z = -towardsNoMansLand(b.team) * tilt;
}

/** A white circle with a cross, painted on the grass (SPEC 4.4). */
function buildSpawnMark(parent: THREE.Object3D, at: Point): void {
  const r = base.spawnMarkRadiusSteps;
  const look = { opacity: 0.85 };
  const ring = new THREE.RingGeometry(r - spawnLineWidth, r, 40);
  groundMark(parent, ring, palette.spawnMark, at.x, at.z, markHeight.line, look);
  const bar = new THREE.PlaneGeometry(spawnLineWidth, r * 1.2);
  groundMark(parent, bar, palette.spawnMark, at.x, at.z, markHeight.line, look);
  groundMark(parent, bar, palette.spawnMark, at.x, at.z, markHeight.line, look).rotation.z =
    Math.PI / 2;
}

export function buildBases(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'bases';
  for (const b of Object.values(bases)) {
    const colour = palette[b.team];
    buildFlagCircle(group, b.flagPole, colour);
    buildFlagPole(group, b);
    buildBox(group, b.ammoBox, palette.ammoBox, palette.ammoBoxLid);
    buildGrenadeBox(group, b.grenadeBox, colour);
    buildMortar(group, b, colour);
    buildSpawnMark(group, b.farSpawn);
  }
  return group;
}
