// Builds the whole field from its parts (SPEC 4). Nothing on the field moves, so its
// shapes are joined into a few big ones that draw faster (SPEC 18.1).

import * as THREE from 'three';
import { buildBases } from './bases';
import { buildGround } from './ground';
import { buildObstacles } from './obstacles';
import { buildRiver } from './river';
import { buildScenery } from './scenery';
import { buildTowers } from './towers';
import { joinStillShapes } from '../draw/merge';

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
  return joinStillShapes(group);
}
