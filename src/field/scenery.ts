// Things around the field: rough grass, the fence and the trees (SPEC 4.1 and 13.1).

import * as THREE from 'three';
import { field } from '../settings';
import { groundMark, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { buildRailing } from './railing';

const outerGrassMargin = 40;
const fencePostSpacing = 4;
const fencePostThickness = 0.15;
const fenceRailThickness = 0.08;
const treeSpacing = 9;
const treeDistanceFromFence = 4;

function buildFence(parent: THREE.Object3D): void {
  const { lengthSteps: length, widthSteps: width, fenceHeightSteps: height } = field;
  const sides = [
    { from: { x: 0, z: 0 }, to: { x: length, z: 0 } },
    { from: { x: 0, z: width }, to: { x: length, z: width } },
    { from: { x: 0, z: 0 }, to: { x: 0, z: width } },
    { from: { x: length, z: 0 }, to: { x: length, z: width } },
  ];
  for (const side of sides) {
    buildRailing(parent, {
      ...side,
      baseY: 0,
      postHeight: height,
      postThickness: fencePostThickness,
      postSpacing: fencePostSpacing,
      railHeights: [height * 0.45, height * 0.9],
      railThickness: fenceRailThickness,
      colour: palette.fence,
    });
  }
}

/** A small, repeatable "random" number from 0 to 1, so the trees look the same every time. */
function wobble(seed: number): number {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function buildTree(parent: THREE.Object3D, x: number, z: number, seed: number): void {
  const size = 0.8 + wobble(seed) * 0.5;
  const trunkHeight = 2.5 * size;
  solid(
    parent,
    new THREE.CylinderGeometry(0.25 * size, 0.35 * size, trunkHeight, 8),
    palette.treeTrunk,
    [x, trunkHeight / 2, z],
  );
  const crown = 2 * size;
  solid(parent, new THREE.SphereGeometry(crown, 14, 10), palette.treeLeaves, [
    x,
    trunkHeight + crown * 0.7,
    z,
  ]);
  solid(parent, new THREE.SphereGeometry(crown * 0.6, 12, 8), palette.treeLeavesLight, [
    x - crown * 0.3,
    trunkHeight + crown * 1.2,
    z - crown * 0.3,
  ]);
}

function buildTrees(parent: THREE.Object3D): void {
  const { lengthSteps: length, widthSteps: width } = field;
  let seed = 1;
  for (let x = treeSpacing / 2; x < length; x += treeSpacing) {
    for (const z of [-treeDistanceFromFence, width + treeDistanceFromFence]) {
      const shift = (wobble(seed) - 0.5) * treeSpacing * 0.5;
      buildTree(parent, x + shift, z + (wobble(seed + 0.5) - 0.5) * 2, seed);
      seed++;
    }
  }
}

export function buildScenery(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'scenery';
  const { lengthSteps: length, widthSteps: width } = field;
  const outer = new THREE.PlaneGeometry(
    length + outerGrassMargin * 2,
    width + outerGrassMargin * 2,
  );
  groundMark(group, outer, palette.roughGrass, length / 2, width / 2, -0.01);
  buildFence(group);
  buildTrees(group);
  return group;
}
