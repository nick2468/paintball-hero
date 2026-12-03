import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { joinPartsOf, joinStillShapes } from '../../src/draw/merge';
import { material } from '../../src/draw/meshes';

function meshes(object: THREE.Object3D): THREE.Mesh[] {
  const found: THREE.Mesh[] = [];
  object.traverse((part) => {
    if (part instanceof THREE.Mesh) found.push(part);
  });
  return found;
}

function corners(object: THREE.Object3D): THREE.Box3 {
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object);
}

/** 3 red boxes and 1 blue box, spread out and turned, inside groups. */
function scene(): THREE.Group {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.set(10, 0, 0);
  group.add(inner);
  const red = material('#ff0000');
  const blue = material('#0000ff');
  for (const [parent, x, look] of [
    [group, 0, red],
    [group, 3, red],
    [inner, 0, red],
    [inner, 5, blue],
  ] as const) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), look);
    box.position.x = x;
    box.rotation.y = 0.5;
    parent.add(box);
  }
  return group;
}

describe('joining still shapes (SPEC 18.1)', () => {
  it('makes one shape for each colour, in the same place', () => {
    const before = scene();
    const after = joinStillShapes(before);
    expect(meshes(after)).toHaveLength(2);
    expect(corners(after).min.toArray()).toEqual(
      corners(before)
        .min.toArray()
        .map((n) => expect.closeTo(n, 6)),
    );
    expect(corners(after).max.toArray()).toEqual(
      corners(before)
        .max.toArray()
        .map((n) => expect.closeTo(n, 6)),
    );
  });

  it('keeps shapes that cast shadows apart from shapes that do not', () => {
    const before = scene();
    const first = meshes(before)[0];
    if (first) first.castShadow = true;
    expect(meshes(joinStillShapes(before))).toHaveLength(3);
  });
});

describe('joining the parts of a moving group', () => {
  it('joins only the shapes straight inside it, and leaves inner groups alone', () => {
    const group = scene();
    joinPartsOf(group);
    expect(group.children.filter((c) => c instanceof THREE.Mesh)).toHaveLength(1);
    expect(group.children.filter((c) => c instanceof THREE.Group)).toHaveLength(1);
  });

  it('keeps many copies of one shape (the paintballs in a tube) as they are', () => {
    const group = new THREE.Group();
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1), material('#ff0000'), 5);
    group.add(
      new THREE.Mesh(new THREE.BoxGeometry(), material('#ff0000')),
      new THREE.Mesh(new THREE.BoxGeometry(), material('#ff0000')),
      balls,
    );
    joinPartsOf(group);
    expect(group.children).toContain(balls);
    expect(group.children).toHaveLength(2);
  });
});
