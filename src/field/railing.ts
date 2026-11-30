// A railing: posts at even spaces, with rails between them. The bridge rails and the
// fence both use this.

import * as THREE from 'three';
import { solid } from '../draw/meshes';

export interface Railing {
  /** Where the railing starts and ends. It must run along x or along z. */
  readonly from: { readonly x: number; readonly z: number };
  readonly to: { readonly x: number; readonly z: number };
  /** The height of the ground (or deck) under the railing. */
  readonly baseY: number;
  readonly postHeight: number;
  readonly postThickness: number;
  readonly postSpacing: number;
  /** Rail heights, measured up from baseY. */
  readonly railHeights: readonly number[];
  readonly railThickness: number;
  readonly colour: string;
}

export function buildRailing(parent: THREE.Object3D, r: Railing): void {
  const lengthX = Math.abs(r.to.x - r.from.x);
  const lengthZ = Math.abs(r.to.z - r.from.z);
  const length = Math.max(lengthX, lengthZ);
  const alongX = lengthX >= lengthZ;
  const midX = (r.from.x + r.to.x) / 2;
  const midZ = (r.from.z + r.to.z) / 2;

  const rail = alongX
    ? new THREE.BoxGeometry(length, r.railThickness, r.railThickness)
    : new THREE.BoxGeometry(r.railThickness, r.railThickness, length);
  for (const height of r.railHeights) {
    solid(parent, rail, r.colour, [midX, r.baseY + height, midZ]);
  }

  const post = new THREE.BoxGeometry(r.postThickness, r.postHeight, r.postThickness);
  const count = Math.round(length / r.postSpacing);
  for (let i = 0; i <= count; i++) {
    const t = count === 0 ? 0 : i / count;
    const x = r.from.x + (r.to.x - r.from.x) * t;
    const z = r.from.z + (r.to.z - r.from.z) * t;
    solid(parent, post, r.colour, [x, r.baseY + r.postHeight / 2, z]);
  }
}
