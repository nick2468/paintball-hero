// The 6 kinds of obstacle (SPEC 4.6). Walls and logs lie north to south.

import * as THREE from 'three';
import { obstacleSizes as sizes } from '../settings';
import { barrelGapSteps, type Obstacle, type ObstacleKind, obstacles } from './layout';
import { solid } from '../draw/meshes';
import { palette } from '../draw/palette';

const mortarRows = 3;
const crossThickness = 0.08;
const rimHeight = 0.05;

type Builder = (parent: THREE.Object3D, x: number, z: number) => void;

const buildWall: Builder = (parent, x, z) => {
  const { lengthSteps: length, thicknessSteps: thick, heightSteps: height } = sizes.wall;
  solid(parent, new THREE.BoxGeometry(thick, height, length), palette.brick, [x, height / 2, z]);
  // Light mortar lines along both faces, so the wall reads as brick.
  const line = new THREE.BoxGeometry(thick + 0.02, 0.03, length + 0.02);
  for (let row = 1; row < mortarRows; row++) {
    solid(parent, line, palette.mortar, [x, (height * row) / mortarRows, z]);
  }
};

const buildLog: Builder = (parent, x, z) => {
  const { lengthSteps: length, acrossSteps: across } = sizes.log;
  const r = across / 2;
  const body = solid(parent, new THREE.CylinderGeometry(r, r, length, 14), palette.log, [x, r, z]);
  body.rotation.x = Math.PI / 2;
  // Pale cut ends.
  const end = new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.02, 14);
  for (const sign of [-1, 1]) {
    const cap = solid(parent, end, palette.woodLight, [x, r, z + (sign * length) / 2]);
    cap.rotation.x = Math.PI / 2;
  }
};

const buildCrate: Builder = (parent, x, z) => {
  const size = sizes.crate.sizeSteps;
  const half = size / 2;
  solid(parent, new THREE.BoxGeometry(size, size, size), palette.crate, [x, half, z]);
  // An X on each side.
  const bar = new THREE.BoxGeometry(size * Math.SQRT2 * 0.92, crossThickness, crossThickness);
  const faces = [
    { dx: 0, dz: half, turnY: 0 },
    { dx: 0, dz: -half, turnY: 0 },
    { dx: half, dz: 0, turnY: Math.PI / 2 },
    { dx: -half, dz: 0, turnY: Math.PI / 2 },
  ];
  for (const face of faces) {
    for (const tilt of [Math.PI / 4, -Math.PI / 4]) {
      const b = solid(parent, bar, palette.crateEdge, [x + face.dx, half, z + face.dz]);
      b.rotation.set(0, face.turnY, tilt, 'YXZ');
    }
  }
};

const buildBarrels: Builder = (parent, x, z) => {
  const { acrossSteps: across, heightSteps: height } = sizes.barrel;
  const r = across / 2;
  const step = (across + barrelGapSteps) / 2;
  const body = new THREE.CylinderGeometry(r, r, height, 16);
  const rim = new THREE.CylinderGeometry(r * 1.04, r * 1.04, rimHeight, 16);
  for (const sign of [-1, 1]) {
    const bx = x + sign * step;
    solid(parent, body, palette.barrel, [bx, height / 2, z]);
    for (const y of [height * 0.2, height * 0.8, height - rimHeight / 2]) {
      solid(parent, rim, palette.barrelRim, [bx, y, z]);
    }
  }
};

const buildRock: Builder = (parent, x, z) => {
  const { acrossSteps: across, heightSteps: height } = sizes.rock;
  const rock = solid(
    parent,
    new THREE.DodecahedronGeometry(across / 2, 0),
    palette.rock,
    [x, height / 2, z],
    {
      flat: true,
    },
  );
  rock.scale.set(1, height / across, 1);
  rock.rotation.y = x + z; // A different turn for each rock, so they do not all look the same.
};

const buildBush: Builder = (parent, x, z) => {
  const { acrossSteps: across, heightSteps: height } = sizes.bush;
  const r = across / 2;
  // A cluster of round leaves. The top of the highest one is at the bush height.
  const parts = [
    { dx: 0, dz: 0, size: r * 0.8, colour: palette.bush },
    { dx: r * 0.35, dz: -r * 0.25, size: r * 0.65, colour: palette.bushLight },
    { dx: -r * 0.35, dz: r * 0.3, size: r * 0.65, colour: palette.bush },
  ];
  for (const p of parts) {
    const leaf = new THREE.SphereGeometry(p.size, 12, 10);
    const y = p === parts[0] ? height - p.size : p.size;
    solid(parent, leaf, p.colour, [x + p.dx, y, z + p.dz]);
  }
};

const builders: Readonly<Record<ObstacleKind, Builder>> = {
  wall: buildWall,
  log: buildLog,
  crate: buildCrate,
  barrels: buildBarrels,
  rock: buildRock,
  bush: buildBush,
};

export function buildObstacle(parent: THREE.Object3D, o: Obstacle): void {
  builders[o.kind](parent, o.centre.x, o.centre.z);
}

export function buildObstacles(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'obstacles';
  for (const o of obstacles) buildObstacle(group, o);
  return group;
}
