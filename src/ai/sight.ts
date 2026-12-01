// What an AI player can see (SPEC 11.3). An AI player sees an enemy who is within the
// sight distance (15 steps), in front of them (in a 120 degree view), not hidden in a bush,
// and not behind an obstacle. Paint goes through bushes, and so does sight: a bush only
// hides who is in it.
// It holds no 3D drawing, so tests can check it.

import { stopperBoxes } from '../combat/paintballs';
import { type Point3, segmentHitsBox } from '../combat/rays';
import { distance } from '../geometry';
import { facing } from '../movement';
import { ai } from '../settings';

export interface Looker {
  readonly eyes: Point3;
  readonly yaw: number;
}

export interface Seen {
  /** The target's feet. */
  readonly feet: Point3;
  /** How tall the target is now: lower while crouching. */
  readonly height: number;
  readonly hidden: boolean;
}

/** True if nothing solid stands between 2 points. */
export function nothingBetween(from: Point3, to: Point3): boolean {
  return !stopperBoxes.some((box) => {
    const t = segmentHitsBox(from, to, box);
    return t !== null && t < 1;
  });
}

/** True if the looker can see the target (SPEC 11.3). */
export function canSee(looker: Looker, target: Seen): boolean {
  if (target.hidden) return false;
  const away = distance(looker.eyes, target.feet);
  if (away > ai.sightDistanceSteps) return false;
  if (away > 0.01) {
    const ahead = facing(looker.yaw);
    const dx = (target.feet.x - looker.eyes.x) / away;
    const dz = (target.feet.z - looker.eyes.z) / away;
    const halfView = ((ai.viewDegrees / 2) * Math.PI) / 180;
    if (ahead.x * dx + ahead.z * dz < Math.cos(halfView)) return false;
  }
  // The looker must see the target's middle (the waist when standing), so a low wall that
  // hides half of them hides them.
  const point = { ...target.feet, y: target.feet.y + target.height / 2 };
  return nothingBetween(looker.eyes, point);
}
