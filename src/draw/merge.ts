// Joins many still shapes into a few big ones, so the computer draws fewer pieces each
// frame (SPEC 18.1). It changes how fast the game draws, not what it looks like.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Returns a new group with one mesh for each material and shadow setting, made from every
 * mesh inside the object. Use it only for things that never move, such as the field.
 */
export function joinStillShapes(object: THREE.Object3D): THREE.Group {
  object.updateMatrixWorld(true);
  const meshes: { mesh: THREE.Mesh; at: THREE.Matrix4 }[] = [];
  object.traverse((part) => {
    if (canJoin(part)) meshes.push({ mesh: part, at: part.matrixWorld });
  });
  const joined = new THREE.Group();
  joined.name = object.name;
  joined.add(...joinMeshes(meshes));
  return joined;
}

/**
 * Joins the shapes that are straight inside a group, the ones that move with it. Groups
 * inside it, which move on their own (such as an arm), stay as they are.
 */
export function joinPartsOf(group: THREE.Object3D): void {
  const meshes = group.children.filter(canJoin).map((mesh) => {
    mesh.updateMatrix();
    return { mesh, at: mesh.matrix };
  });
  if (meshes.length < 2) return;
  group.remove(...meshes.map((m) => m.mesh));
  group.add(...joinMeshes(meshes));
}

/**
 * True for a plain shape. Many copies of one shape (an InstancedMesh, such as the
 * paintballs in a gun's tube) change while playing, so they stay as they are.
 */
function canJoin(part: THREE.Object3D): part is THREE.Mesh {
  return part instanceof THREE.Mesh && !(part instanceof THREE.InstancedMesh);
}

/** One mesh for each material and shadow setting, with every shape moved to "at". */
function joinMeshes(meshes: readonly { mesh: THREE.Mesh; at: THREE.Matrix4 }[]): THREE.Mesh[] {
  const sets = new Map<
    string,
    { material: THREE.Material; cast: boolean; receive: boolean; parts: THREE.BufferGeometry[] }
  >();
  for (const { mesh, at } of meshes) {
    if (Array.isArray(mesh.material)) throw new Error('A shape with many materials.');
    const material = mesh.material as THREE.Material;
    const key = `${material.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`;
    let set = sets.get(key);
    if (!set) {
      set = { material, cast: mesh.castShadow, receive: mesh.receiveShadow, parts: [] };
      sets.set(key, set);
    }
    set.parts.push(placed(mesh.geometry, at));
  }
  return [...sets.values()].map((set) => {
    const geometry = mergeGeometries(set.parts);
    if (!geometry) throw new Error('The shapes could not be joined.');
    const mesh = new THREE.Mesh(geometry, set.material);
    mesh.castShadow = set.cast;
    mesh.receiveShadow = set.receive;
    return mesh;
  });
}

/** A copy of a shape, moved to where it stands, with only what the light needs. */
function placed(shape: THREE.BufferGeometry, at: THREE.Matrix4): THREE.BufferGeometry {
  const copy = shape.index ? shape.toNonIndexed() : shape.clone();
  for (const name of Object.keys(copy.attributes)) {
    if (name !== 'position' && name !== 'normal') copy.deleteAttribute(name);
  }
  if (!copy.attributes.normal) copy.computeVertexNormals();
  copy.clearGroups();
  copy.applyMatrix4(at);
  return copy;
}
