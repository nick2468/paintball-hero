// Paintballs in flight (SPEC 5.3). A paintball flies straight, drops a little with
// gravity, and stops at the first thing it hits: a character, an obstacle or the ground.
// It holds no 3D drawing, so tests can check it.

import { paintStoppers } from '../collision';
import type { TeamName } from '../field/layout';
import { radians } from '../geometry';
import { field, gravity, paintball } from '../settings';
import {
  type Box3,
  type Cylinder,
  type Point3,
  pointAlong,
  segmentHitsBox,
  segmentHitsCylinder,
} from './rays';

export interface Paintball {
  readonly team: TeamName;
  readonly shooterId: string;
  readonly position: Point3;
  readonly velocity: Point3;
  readonly ageSeconds: number;
}

/** Something a paintball can hit: a character's body. */
export interface Target {
  readonly id: string;
  readonly body: Cylinder;
}

/** Where a paintball stopped. */
export interface Landing {
  readonly ball: Paintball;
  readonly at: Point3;
  /** The character it hit, or null for scenery and the ground. */
  readonly characterId: string | null;
}

/** A paintball is gone after this long, or this far outside the field. */
const longestFlightSeconds = 4;
const outsideFieldSteps = 10;

/** Everything that stops paintballs and grenades, as boxes. */
export const stopperBoxes: readonly Box3[] = paintStoppers.map((s) => ({
  min: { x: s.rect.minX, y: s.bottom, z: s.rect.minZ },
  max: { x: s.rect.maxX, y: s.top, z: s.rect.maxZ },
}));

/** The direction a yaw and pitch face, as one step. Yaw 0 faces north; pitch up is positive. */
export function aimDirection(yaw: number, pitch: number): Point3 {
  return {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  };
}

/**
 * Starts a paintball. Its direction strays from the aim by up to "spreadDegrees", in a
 * random direction (SPEC 5.1). "random" returns numbers from 0 to 1.
 */
export function launch(
  team: TeamName,
  shooterId: string,
  from: Point3,
  yaw: number,
  pitch: number,
  spreadDegrees: number,
  random: () => number,
): Paintball {
  const stray = radians(spreadDegrees) * Math.sqrt(random());
  const turn = random() * Math.PI * 2;
  const d = aimDirection(yaw + stray * Math.cos(turn), pitch + stray * Math.sin(turn));
  const speed = paintball.speedStepsPerSecond;
  return {
    team,
    shooterId,
    position: from,
    velocity: { x: d.x * speed, y: d.y * speed, z: d.z * speed },
    ageSeconds: 0,
  };
}

function isGone(ball: Paintball): boolean {
  const p = ball.position;
  return (
    ball.ageSeconds > longestFlightSeconds ||
    p.x < -outsideFieldSteps ||
    p.x > field.lengthSteps + outsideFieldSteps ||
    p.z < -outsideFieldSteps ||
    p.z > field.widthSteps + outsideFieldSteps
  );
}

/** Finds the first thing the paintball touches on its way from "from" to "to". */
function firstHit(
  ball: Paintball,
  from: Point3,
  to: Point3,
  targets: readonly Target[],
): { t: number; characterId: string | null } | null {
  let best: { t: number; characterId: string | null } | null = null;
  const keep = (t: number | null, characterId: string | null) => {
    if (t !== null && (best === null || t < best.t)) best = { t, characterId };
  };
  for (const target of targets) {
    if (target.id !== ball.shooterId) keep(segmentHitsCylinder(from, to, target.body), target.id);
  }
  for (const box of stopperBoxes) keep(segmentHitsBox(from, to, box), null);
  if (to.y <= 0 && from.y > 0) keep(from.y / (from.y - to.y), null);
  return best;
}

/** Moves every paintball on, and reports the ones that stopped. */
export function fly(
  balls: readonly Paintball[],
  seconds: number,
  targets: readonly Target[],
): { flying: Paintball[]; landed: Landing[] } {
  const flying: Paintball[] = [];
  const landed: Landing[] = [];
  for (const ball of balls) {
    const velocity = {
      ...ball.velocity,
      y: ball.velocity.y - gravity.paintballsStepsPerSecondSquared * seconds,
    };
    const from = ball.position;
    const to = {
      x: from.x + velocity.x * seconds,
      y: from.y + velocity.y * seconds,
      z: from.z + velocity.z * seconds,
    };
    const hit = firstHit(ball, from, to, targets);
    if (hit) {
      landed.push({ ball, at: pointAlong(from, to, hit.t), characterId: hit.characterId });
      continue;
    }
    const moved = { ...ball, position: to, velocity, ageSeconds: ball.ageSeconds + seconds };
    if (!isGone(moved)) flying.push(moved);
  }
  return { flying, landed };
}
