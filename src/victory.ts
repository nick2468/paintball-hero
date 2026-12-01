// The victory dance (SPEC 10.5, James's choices): the red team gathers in a ring around
// the red flag pole and waves their guns in the air, and the camera flies out of the
// player's head to watch. This file works out the places and the movement. It holds no 3D
// drawing, so tests can check it.

import type { Point3 } from './combat/rays';
import { bases, type TeamName, towardsNoMansLand } from './field/layout';
import type { Point } from './geometry';
import { yawTowards } from './movement';
import { victory } from './settings';

/** Where the camera watches the dance from, and the spot it looks at. */
export function danceCamera(team: TeamName): { at: Point3; lookAt: Point3 } {
  const pole = bases[team].flagPole;
  return {
    // Out towards No Man's Land, so the camera looks back at the team's own base.
    at: {
      x: pole.x + towardsNoMansLand(team) * victory.cameraBackSteps,
      y: victory.cameraUpSteps,
      z: pole.z,
    },
    lookAt: { x: pole.x, y: 1, z: pole.z },
  };
}

/**
 * Where each dancer stands, and which way they face: in a ring around the flag pole, with
 * everyone facing the camera.
 */
export function danceSpots(team: TeamName, count: number): { at: Point; yaw: number }[] {
  const pole = bases[team].flagPole;
  const camera = danceCamera(team).at;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const at = {
      x: pole.x + Math.cos(angle) * victory.danceCircleSteps,
      z: pole.z + Math.sin(angle) * victory.danceCircleSteps,
    };
    return { at, yaw: yawTowards(at, camera) };
  });
}

/** How far the camera is along its flight, from 0 (just started) to 1 (arrived), eased. */
export function flight(seconds: number): number {
  const t = Math.min(1, Math.max(0, seconds / victory.cameraFlySeconds));
  return t * t * (3 - 2 * t); // Starts and ends gently.
}

/** A point part of the way from one point to another. */
export function between(from: Point3, to: Point3, part: number): Point3 {
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
    z: from.z + (to.z - from.z) * part,
  };
}

/**
 * How far the arms are turned up at the shoulders while waving a gun in the air: from
 * straight up, swaying a little back and forth.
 */
export function armsUp(seconds: number): number {
  const up = Math.PI * 0.85; // Nearly straight up, a little in front of the head.
  const sway = (victory.waveDegrees * Math.PI) / 180;
  return up + sway * Math.sin(seconds * victory.wavesPerSecond * Math.PI * 2);
}

/** A little bounce while dancing, in steps. */
export function bounce(seconds: number): number {
  return victory.bounceSteps * Math.abs(Math.sin(seconds * victory.wavesPerSecond * Math.PI));
}
