// Flag poles, flags, flag circles, ammo boxes and spawn point marks (SPEC 4.3 and 4.4).

import * as THREE from 'three';
import type { Point } from '../geometry';
import { base } from '../settings';
import { type Base, bases, flagCircleRadius } from './layout';
import { groundMark, markHeight, solid } from '../draw/meshes';
import { palette } from '../draw/palette';

const poleRadius = 0.08;
const flagSize = { length: 1.4, height: 0.9, thickness: 0.04 };
const circleLineWidth = 0.25;
const circleFillOpacity = 0.2;
const ammoBoxSize = { x: 1, y: 0.6, z: 0.7 };
const lidHeight = 0.12;
const spawnLineWidth = 0.2;

function buildFlag(parent: THREE.Object3D, b: Base, colour: string): void {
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
  // The cloth sticks out to the north, so players coming from either base see its face.
  const cloth = new THREE.BoxGeometry(flagSize.thickness, flagSize.height, flagSize.length);
  const clothY = height - flagSize.height / 2 - 0.1;
  solid(parent, cloth, colour, [x, clothY, z - flagSize.length / 2]);
}

function buildFlagCircle(parent: THREE.Object3D, centre: Point, colour: string): void {
  const r = flagCircleRadius;
  groundMark(parent, new THREE.CircleGeometry(r, 48), colour, centre.x, centre.z, markHeight.tint, {
    opacity: circleFillOpacity,
  });
  const ring = new THREE.RingGeometry(r - circleLineWidth, r, 48);
  groundMark(parent, ring, colour, centre.x, centre.z, markHeight.circle);
}

function buildAmmoBox(parent: THREE.Object3D, at: Point): void {
  const box = new THREE.BoxGeometry(ammoBoxSize.x, ammoBoxSize.y, ammoBoxSize.z);
  solid(parent, box, palette.ammoBox, [at.x, ammoBoxSize.y / 2, at.z]);
  const lid = new THREE.BoxGeometry(ammoBoxSize.x + 0.05, lidHeight, ammoBoxSize.z + 0.05);
  solid(parent, lid, palette.ammoBoxLid, [at.x, ammoBoxSize.y + lidHeight / 2, at.z]);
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
    buildFlag(group, b, colour);
    buildAmmoBox(group, b.ammoBox);
    buildSpawnMark(group, b.farSpawn);
  }
  return group;
}
