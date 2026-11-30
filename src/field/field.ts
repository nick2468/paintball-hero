// Builds the whole field from its parts (SPEC 4).

import * as THREE from 'three';
import { buildBases } from './bases';
import { buildGround } from './ground';
import { buildObstacles } from './obstacles';
import { buildRiver } from './river';
import { buildScenery } from './scenery';
import { buildTowers } from './towers';

export function buildField(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'field';
  group.add(
    buildScenery(),
    buildGround(),
    buildRiver(),
    buildBases(),
    buildTowers(),
    buildObstacles(),
  );
  return group;
}
