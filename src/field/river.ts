// The river and the bridge (SPEC 4.2).

import * as THREE from 'three';
import type { Point } from '../geometry';
import { railHeightSteps as railHeight, river } from '../settings';
import { bridge, riverCentreLine } from './layout';
import { markHeight, material, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { buildRailing } from './railing';

const pointsPerCurve = 24;
const sandEachSide = 0.6;
const deckThickness = 0.3;
const plankGap = 1;
const railThickness = 0.15;
const postSpacing = 1.5;

/** A flat strip that follows a line on the ground, with the same width all along. */
function ribbon(line: readonly Point[], width: number, height: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  line.forEach((point, i) => {
    const before = line[Math.max(i - 1, 0)] ?? point;
    const after = line[Math.min(i + 1, line.length - 1)] ?? point;
    // The direction along the line, turned a quarter turn, points to the sides.
    const alongX = after.x - before.x;
    const alongZ = after.z - before.z;
    const size = Math.hypot(alongX, alongZ) || 1;
    const sideX = (alongZ / size) * (width / 2);
    const sideZ = (-alongX / size) * (width / 2);
    positions.push(
      point.x + sideX,
      height,
      point.z + sideZ,
      point.x - sideX,
      height,
      point.z - sideZ,
    );
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function flatOnGround(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  colour: string,
): void {
  const mesh = new THREE.Mesh(geometry, material(colour, { doubleSided: true }));
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function buildBridge(parent: THREE.Object3D): void {
  const deckTop = river.bridgeDeckTopSteps;
  const length = bridge.maxX - bridge.minX;
  const width = bridge.maxZ - bridge.minZ;
  const centreX = (bridge.minX + bridge.maxX) / 2;
  const centreZ = (bridge.minZ + bridge.maxZ) / 2;
  const deckY = deckTop - deckThickness / 2;

  solid(parent, new THREE.BoxGeometry(length, deckThickness, width), palette.wood, [
    centreX,
    deckY,
    centreZ,
  ]);

  // Dark lines between the planks.
  const gapLine = new THREE.BoxGeometry(0.06, 0.02, width);
  for (let x = bridge.minX + plankGap; x < bridge.maxX; x += plankGap) {
    solid(parent, gapLine, palette.woodDark, [x, deckTop, centreZ]);
  }

  // A rail along the north edge and the south edge.
  for (const z of [bridge.minZ, bridge.maxZ]) {
    buildRailing(parent, {
      from: { x: bridge.minX, z },
      to: { x: bridge.maxX, z },
      baseY: deckTop,
      postHeight: railHeight,
      postThickness: railThickness,
      postSpacing,
      railHeights: [railHeight],
      railThickness,
      colour: palette.woodDark,
    });
  }
}

export function buildRiver(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'river';
  const line = riverCentreLine(pointsPerCurve);
  flatOnGround(
    group,
    ribbon(line, river.widthSteps + sandEachSide * 2, markHeight.sand),
    palette.sand,
  );
  flatOnGround(group, ribbon(line, river.widthSteps, markHeight.water), palette.water);
  buildBridge(group);
  return group;
}
