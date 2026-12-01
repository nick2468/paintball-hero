// Where the camera is. While playing, it is in the player's eyes. After a win, it flies out
// of the player's head to watch the victory dance (SPEC 10.5, James's choice).

import type * as THREE from 'three';
import type { Point3 } from './combat/rays';
import type { TeamName } from './field/layout';
import { facing } from './movement';
import { between, danceCamera, flight } from './victory';

/** How far ahead of the eyes the camera looks as it starts to fly out, in steps. */
const lookAheadSteps = 10;

/**
 * Puts the camera in the player's eyes, looking where they look. With danceSeconds (the
 * time since the win), it flies out from the eyes to watch the dance.
 */
export function placeCamera(
  camera: THREE.Camera,
  eye: Point3,
  look: { readonly yaw: number; readonly pitch: number },
  danceSeconds: number | null,
  team: TeamName,
): void {
  if (danceSeconds === null) {
    camera.position.set(eye.x, eye.y, eye.z);
    camera.rotation.set(look.pitch, look.yaw, 0);
    return;
  }
  const part = flight(danceSeconds);
  const ahead = facing(look.yaw);
  const lookingAt = {
    x: eye.x + ahead.x * lookAheadSteps,
    y: eye.y,
    z: eye.z + ahead.z * lookAheadSteps,
  };
  const watch = danceCamera(team);
  const at = between(eye, watch.at, part);
  const target = between(lookingAt, watch.lookAt, part);
  camera.position.set(at.x, at.y, at.z);
  camera.lookAt(target.x, target.y, target.z);
}
