// Shared helpers for making 3D shapes. Every 3D part uses these, so that materials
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

/** A darker (factor below 1) or lighter (factor above 1) version of a colour. */
export function shade(colour: string, factor: number): string {
  const c = new THREE.Color(colour).multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

/** Stops every shape in a group from casting shadows. */
export function noShadows(object: THREE.Object3D): void {
  object.traverse((part) => {
    part.castShadow = false;
  });
}

/**
 * Makes an arm: a box that stretches from one point to another, with a round hand (a
 * glove) at the far end. Both points are in the parent's own space.
 */
export function limb(
  parent: THREE.Object3D,
  from: THREE.Vector3,
  to: THREE.Vector3,
  thickness: number,
  colour: string,
  hand: { readonly radius: number; readonly colour: string },
): void {
  const box = new THREE.BoxGeometry(thickness, thickness, from.distanceTo(to));
  stretched(parent, box, colour, from, to);
  solid(parent, new THREE.SphereGeometry(hand.radius, 12, 10), hand.colour, to.toArray());
}

/** Makes a round rod, like a pipe or a leg, from one point to another. */
export function rod(
  parent: THREE.Object3D,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  colour: string,
): THREE.Mesh {
  // A cylinder stands along y. Lay it along z, the way stretched() wants it.
  const shape = new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), 12);
  return stretched(parent, shape.rotateX(Math.PI / 2), colour, from, to);
}

/**
 * Places a solid shape that is long along z so that it reaches from one point to
 * another. Both points are in the parent's own space. Arms and rods both use it.
 */
function stretched(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  colour: string,
  from: THREE.Vector3,
  to: THREE.Vector3,
): THREE.Mesh {
  const middle = from.clone().add(to).multiplyScalar(0.5);
  const mesh = solid(parent, geometry, colour, middle.toArray());
  // Turn z to point from "from" to "to".
  const direction = to.clone().sub(from).normalize();
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
  return mesh;
}
