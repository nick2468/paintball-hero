// How an AI player moves its feet: turning a direction into the movement keys, getting off
// a tower it climbed by accident, and stepping sideways round someone in the way. The
// thinking (where to go and why) is in src/ai/brain.ts. It holds no 3D drawing.

import type { Fighter, PlayerInput } from '../fighters';
import {
  ladderTop,
  obstacleFootprint,
  obstacles,
  sideDirections,
  type Tower,
  towers,
} from '../field/layout';
import { distance, type Point, rectOverlapsCircle } from '../geometry';
import { facing, yawTowards } from '../movement';
import { ai, body } from '../settings';
import { ladderFootNear, onTowerArea } from './paths';

/** How far a direction must point forward or sideways before the AI presses that key. */
const keyThreshold = 0.38;
/** Moving less than this in one frame counts as standing still, in steps. */
const barelyMoved = 0.01;

/** No keys pressed. */
export const standStill: Omit<PlayerInput, 'yaw' | 'pitch'> = {
  forward: false,
  back: false,
  left: false,
  right: false,
  jump: false,
  shoot: false,
  throwGrenade: false,
  useBrush: false,
  ask: false,
  crouch: false,
};

/** Turns a direction on the ground into the movement keys, for a character facing yaw. */
export function keysFor(
  direction: Point | null,
  yaw: number,
): Pick<PlayerInput, 'forward' | 'back' | 'left' | 'right'> {
  if (!direction) return { forward: false, back: false, left: false, right: false };
  const ahead = facing(yaw);
  const right = { x: -ahead.z, z: ahead.x };
  const forwards = direction.x * ahead.x + direction.z * ahead.z;
  const sideways = direction.x * right.x + direction.z * right.z;
  return {
    forward: forwards > keyThreshold,
    back: forwards < -keyThreshold,
    right: sideways > keyThreshold,
    left: sideways < -keyThreshold,
  };
}

/** The direction from one spot to another, 1 step long. */
export function towards(from: Point, to: Point): Point {
  const d = distance(from, to);
  return { x: (to.x - from.x) / d, z: (to.z - from.z) / d };
}

/** The tower whose platform a character stands on, or null. */
function platformUnder(f: Fighter): Tower | null {
  if (f.mover.feetY <= body.stepUpSteps) return null;
  return towers.find((t) => onTowerArea(f.mover.position, t)) ?? null;
}

/** True while a character climbs a tower ladder or stands on a tower platform. */
export function upTower(f: Fighter): boolean {
  return f.mover.climb !== null || platformUnder(f) !== null;
}

/**
 * No AI job uses the towers. If an AI player ends up on a platform anyway, it walks to the
 * top of the ladder, facing out, and walks on to climb down (src/movement.ts). At the foot
 * of a ladder, it first steps away, facing out, so it does not climb by accident.
 * Gives the way to walk and to face, or null when the AI player is nowhere near a ladder.
 */
export function wayOffTower(me: Fighter): { direction: Point; yaw: number } | null {
  if (me.mover.climb) return null;
  const at = me.mover.position;
  const up = platformUnder(me);
  const t = up ?? (me.mover.feetY <= body.stepUpSteps ? ladderFootNear(at) : null);
  if (!t) return null;
  const out = sideDirections[t.ladderSide];
  const top = ladderTop(t);
  const yaw = yawTowards(at, { x: at.x + out.x, z: at.z + out.z });
  const direction = up && distance(at, top) > ai.arriveSteps ? towards(at, top) : out;
  return { direction, yaw };
}

/** How long an AI player has wanted to move but not moved, in seconds. */
export function stuckFor(
  wasStuck: number,
  wantsToMove: boolean,
  from: Point | null,
  to: Point,
  seconds: number,
): number {
  const moved = from ? distance(from, to) : Infinity;
  return wantsToMove && moved < barelyMoved ? wasStuck + seconds : 0;
}

/**
 * Steps sideways round someone in the way (characters are solid, James's play test).
 * After a short time stuck, it walks to one side, then the other side each second.
 */
export function sidestep(direction: Point | null, stuckSeconds: number): Point | null {
  if (!direction || stuckSeconds < ai.unstickAfterSeconds) return direction;
  const side = Math.floor(stuckSeconds) % 2 === 0 ? 1 : -1;
  return { x: -direction.z * side, z: direction.x * side };
}

/** True if something low that gives cover (not a bush) is right next to this spot. */
export function lowCoverNear(at: Point): boolean {
  const near = { centre: at, radius: ai.coverWithinSteps };
  return obstacles.some((o) => o.kind !== 'bush' && rectOverlapsCircle(obstacleFootprint(o), near));
}
