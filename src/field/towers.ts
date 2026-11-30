// The 4 wooden towers, each with a platform, a rail, a roof and a ladder (SPEC 4.5).

import * as THREE from 'three';
import { railHeightSteps, tower } from '../settings';
import {
  ladderOutSteps,
  platformRailPieces,
  sideDirections as sideOffsets,
  type Tower,
  towerLegCentres,
  towerRailThicknessSteps,
  towers,
} from './layout';
import { solid } from '../draw/meshes';
import { palette } from '../draw/palette';

const platformThickness = 0.25;
const roofPostHeight = 2.2;
const roofHeight = 1.6;
const rungSpacing = 0.4;

function buildLadder(parent: THREE.Object3D, t: Tower): void {
  const side = sideOffsets[t.ladderSide];
  const half = tower.sizeSteps / 2;
  const height = tower.platformHeightSteps;
  const x = t.centre.x + side.x * (half + ladderOutSteps);
  const z = t.centre.z + side.z * (half + ladderOutSteps);
  const along = side.x === 0 ? { x: 1, z: 0 } : { x: 0, z: 1 }; // Across the ladder.
  const ladderWidth = tower.ladderWidthSteps;
  const rail = new THREE.BoxGeometry(0.1, height + 0.6, 0.1);
  for (const sign of [-1, 1]) {
    const offset = (sign * ladderWidth) / 2;
    solid(parent, rail, palette.woodDark, [
      x + along.x * offset,
      (height + 0.6) / 2,
      z + along.z * offset,
    ]);
  }
  const rung = new THREE.BoxGeometry(
    along.x ? ladderWidth : 0.08,
    0.06,
    along.z ? ladderWidth : 0.08,
  );
  for (let y = rungSpacing; y < height; y += rungSpacing) {
    solid(parent, rung, palette.woodLight, [x, y, z]);
  }
}

/** The rail around the platform, with a gap where the ladder comes up. */
function buildPlatformRail(parent: THREE.Object3D, t: Tower, railY: number): void {
  for (const rect of platformRailPieces(t)) {
    const geometry = new THREE.BoxGeometry(
      rect.maxX - rect.minX,
      towerRailThicknessSteps,
      rect.maxZ - rect.minZ,
    );
    const at: THREE.Vector3Tuple = [
      (rect.minX + rect.maxX) / 2,
      railY,
      (rect.minZ + rect.maxZ) / 2,
    ];
    solid(parent, geometry, palette.woodDark, at);
  }
}

function buildTower(parent: THREE.Object3D, t: Tower): void {
  const size = tower.sizeSteps;
  const legThickness = tower.legThicknessSteps;
  const half = size / 2 - legThickness / 2;
  const height = tower.platformHeightSteps;
  const { x, z } = t.centre;

  // Legs, from the ground up to the roof.
  const legHeight = height + roofPostHeight;
  const leg = new THREE.BoxGeometry(legThickness, legHeight, legThickness);
  for (const centre of towerLegCentres(t)) {
    solid(parent, leg, palette.log, [centre.x, legHeight / 2, centre.z]);
  }

  // Cross braces under the platform, on the north and south sides.
  const braceLength = Math.hypot(size, height);
  const brace = new THREE.BoxGeometry(braceLength, 0.12, 0.12);
  for (const dz of [-half, half]) {
    const b = solid(parent, brace, palette.woodDark, [x, height / 2, z + dz]);
    b.rotation.z = Math.atan2(height, size);
  }

  // Platform and rail.
  solid(parent, new THREE.BoxGeometry(size, platformThickness, size), palette.wood, [x, height, z]);
  buildPlatformRail(parent, t, height + railHeightSteps);

  // A four-sided roof, turned so its edges line up with the platform.
  const roof = new THREE.ConeGeometry((size / 2) * Math.SQRT2 + 0.3, roofHeight, 4);
  const r = solid(parent, roof, palette.woodDark, [x, legHeight + roofHeight / 2, z], {
    flat: true,
  });
  r.rotation.y = Math.PI / 4;

  buildLadder(parent, t);
}

export function buildTowers(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'towers';
  for (const t of towers) buildTower(group, t);
  return group;
}
