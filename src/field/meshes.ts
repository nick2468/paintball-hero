// Shared helpers for making 3D shapes. Every field part uses these, so that materials
// are made once and every solid shape casts and receives shadows the same way.

import * as THREE from 'three';

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** Options for a material. */
export interface Look {
  readonly opacity?: number;
  readonly flat?: boolean;
  /** Draw both faces. Use for flat shapes made by hand. */
  readonly doubleSided?: boolean;
}

/** Returns one shared material for each colour and look. */
export function material(colour: string, look: Look = {}): THREE.MeshStandardMaterial {
  const key = `${colour}|${look.opacity ?? 1}|${look.flat ?? false}|${look.doubleSided ?? false}`;
  let made = materials.get(key);
  if (!made) {
    made = new THREE.MeshStandardMaterial({
      color: colour,
      roughness: 0.85,
      transparent: look.opacity !== undefined,
      opacity: look.opacity ?? 1,
      flatShading: look.flat ?? false,
      side: look.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    materials.set(key, made);
  }
  return made;
}

/** Makes a solid shape that casts and receives shadows, and adds it to a group. */
export function solid(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  colour: string,
  position: THREE.Vector3Tuple,
  look: Look = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material(colour, look));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Makes a flat shape that lies on the ground, and adds it to a group. It receives
 * shadows but does not cast them. "height" lifts it a little above the grass, so that
 * flat shapes on top of each other draw in the right order.
 */
export function groundMark(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  colour: string,
  x: number,
  z: number,
  height: number,
  look: Look = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material(colour, look));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, height, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** How high each kind of ground mark sits above the grass, from lowest to highest. */
export const markHeight = {
  stripe: 0.005,
  tint: 0.01,
  sand: 0.015,
  water: 0.025,
  line: 0.03,
  circle: 0.035,
} as const;
