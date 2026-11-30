// The frozen look (James, after phase 5): a frozen character turns a blue icy colour, with
// icicles hanging down from their face. Paint splashes keep their own colour.

import * as THREE from 'three';
import { body } from '../settings';
import { material } from '../draw/meshes';
import { palette } from '../draw/palette';

/** How far each colour moves towards ice blue: 0 is no change, 1 is all ice. */
const iceAmount = 0.6;
const icicleOpacity = 0.85;
/** The icicles hang from just under the goggles, in front of the face. */
const icicleTop = body.heightSteps * 0.84;
const icicleFront = -0.12;
const icicles = [
  { x: -0.08, length: 0.08 },
  { x: -0.04, length: 0.13 },
  { x: 0, length: 0.1 },
  { x: 0.04, length: 0.14 },
  { x: 0.08, length: 0.07 },
];

/** The icy version of a material: the same look, with its colour moved towards ice. */
function icy(normal: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const colour = normal.color.clone().lerp(new THREE.Color(palette.ice), iceAmount);
  return material(`#${colour.getHexString()}`, {
    opacity: normal.transparent ? normal.opacity : undefined,
    flat: normal.flatShading,
  });
}

/** True if the shape is part of a paint splash, which keeps its colour. */
function isPaint(part: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = part; p; p = p.parent) {
    if (p.name === 'paint') return true;
  }
  return false;
}

function buildIcicles(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'icicles';
  const look = material(palette.icicle, { opacity: icicleOpacity });
  for (const icicle of icicles) {
    // A cone points up, so turn it over to hang down.
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.018, icicle.length, 6), look);
    cone.rotation.x = Math.PI;
    cone.position.set(icicle.x, icicleTop - icicle.length / 2, icicleFront);
    group.add(cone);
  }
  return group;
}

/**
 * Shows or hides the frozen look on a model. "withIcicles" is false for the player's own
 * arm and gun, which have no face.
 */
export function showFrozenLook(model: THREE.Object3D, frozen: boolean, withIcicles: boolean): void {
  if ((model.userData.frozen ?? false) === frozen) return;
  model.userData.frozen = frozen;
  model.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || isPaint(part) || part.parent?.name === 'icicles') return;
    if (!(part.material instanceof THREE.MeshStandardMaterial)) return;
    if (frozen) {
      part.userData.normalMaterial = part.material;
      part.material = icy(part.material);
    } else if (part.userData.normalMaterial) {
      part.material = part.userData.normalMaterial as THREE.Material;
    }
  });
  const old = model.getObjectByName('icicles');
  if (old) model.remove(old);
  if (frozen && withIcicles) model.add(buildIcicles());
}
