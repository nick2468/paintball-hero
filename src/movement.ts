// How a character walks, jumps and climbs tower ladders (SPEC 3.2, 4.5 and 12.3).
// It holds no 3D drawing, so tests can check it. Every character will use it.
//
// Facing ("yaw") is an angle in radians around the up direction. Yaw 0 faces north
// (smaller z). Yaw -π/2 faces east (larger x), towards No Man's Land for the red team.

import { canStand, supportHeight } from './collision';
import { distance, type Point } from './geometry';
import { ladderFoot, ladderTop, sideDirections, towers } from './field/layout';
import { gravity, movement, tower } from './settings';

/** A climb up or down a ladder, in progress. */
export interface Climb {
  readonly from: Point & { readonly y: number };
  readonly to: Point & { readonly y: number };
  readonly elapsedSeconds: number;
}

export interface MoverState {
  readonly position: Point;
  /** The height of the character's feet. */
  readonly feetY: number;
  /** Up is positive. */
  readonly verticalSpeed: number;
  readonly climb: Climb | null;
}

/** What the character wants to do this moment. */
export interface MoveInput {
  readonly forward: boolean;
  readonly back: boolean;
  readonly left: boolean;
  readonly right: boolean;
  readonly jump: boolean;
  readonly yaw: number;
}

/** How closely a character must face a ladder to climb it (1 means straight at it). */
const ladderFacing = 0.5;
/** Small heights below this count as "on the ground" or "at the same height". */
const nearlyZero = 0.01;

export function startState(at: Point): MoverState {
  return { position: at, feetY: supportHeight(at, 0), verticalSpeed: 0, climb: null };
}

/** The direction a yaw faces, as one step on the ground. */
export function facing(yaw: number): Point {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** The 4 movement keys. */
export type MoveKeys = Pick<MoveInput, 'forward' | 'back' | 'left' | 'right'>;

/** How far a direction must point forward or sideways before its key is pressed. */
const keyThreshold = 0.38;

/**
 * Turns a direction on the ground (1 step long) into the movement keys, for a character
 * facing yaw. The AI players use it, and so does the touch move stick.
 */
export function keysFor(direction: Point | null, yaw: number): MoveKeys {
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

/** The yaw that faces from one spot towards another: the opposite of facing. */
export function yawTowards(from: Point, to: Point): number {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

/** The speed to leave the ground at, so that a jump reaches the jump height. */
export const jumpSpeed = Math.sqrt(
  2 * gravity.jumpsStepsPerSecondSquared * movement.jumpHeightSteps,
);

function onGround(state: MoverState): boolean {
  return (
    state.verticalSpeed <= 0 &&
    state.feetY - supportHeight(state.position, state.feetY) < nearlyZero
  );
}

/** Starts a ladder climb, if the character is in the right place and facing the right way. */
function startClimb(state: MoverState, input: MoveInput): Climb | null {
  if (!input.forward || !onGround(state)) return null;
  const ahead = facing(input.yaw);
  const reach = tower.ladderReachSteps;
  const top = tower.platformHeightSteps;
  for (const t of towers) {
    const out = sideDirections[t.ladderSide];
    const facesOut = ahead.x * out.x + ahead.z * out.z;
    const foot = ladderFoot(t);
    const head = ladderTop(t);
    const { position: p, feetY } = state;
    if (feetY < nearlyZero && distance(p, foot) < reach && -facesOut > ladderFacing) {
      return { from: { ...p, y: feetY }, to: { ...head, y: top }, elapsedSeconds: 0 };
    }
    if (
      Math.abs(feetY - top) < nearlyZero &&
      distance(p, head) < reach &&
      facesOut > ladderFacing
    ) {
      return { from: { ...p, y: feetY }, to: { ...foot, y: 0 }, elapsedSeconds: 0 };
    }
  }
  return null;
}

function continueClimb(climb: Climb, seconds: number): MoverState {
  const elapsedSeconds = climb.elapsedSeconds + seconds;
  const t = Math.min(elapsedSeconds / movement.ladderClimbSeconds, 1);
  const mix = (a: number, b: number) => a + (b - a) * t;
  const position = { x: mix(climb.from.x, climb.to.x), z: mix(climb.from.z, climb.to.z) };
  const feetY = mix(climb.from.y, climb.to.y);
  return {
    position,
    feetY,
    verticalSpeed: 0,
    climb: t < 1 ? { ...climb, elapsedSeconds } : null,
  };
}

/** How many times to try a smaller step when a full step is blocked. */
const smallerStepTries = 4;

/**
 * Moves as far as possible towards a spot. If the full step is blocked, it tries half the
 * step, then a quarter, and so on, so a character can walk right up to a wall.
 */
function tryStep(from: Point, stepX: number, stepZ: number, feetY: number): Point {
  let scale = 1;
  for (let i = 0; i <= smallerStepTries; i++) {
    const to = { x: from.x + stepX * scale, z: from.z + stepZ * scale };
    if (canStand(to, feetY)) return to;
    scale /= 2;
  }
  return from;
}

/** Moves along the ground one direction at a time, so a character slides along walls. */
function walk(state: MoverState, input: MoveInput, speed: number, seconds: number): Point {
  const ahead = facing(input.yaw);
  const right = { x: -ahead.z, z: ahead.x };
  const wanted = [
    { on: input.forward, d: ahead, sign: 1 },
    { on: input.back, d: ahead, sign: -1 },
    { on: input.right, d: right, sign: 1 },
    { on: input.left, d: right, sign: -1 },
  ].filter((w) => w.on);
  const x = wanted.reduce((sum, w) => sum + w.d.x * w.sign, 0);
  const z = wanted.reduce((sum, w) => sum + w.d.z * w.sign, 0);
  const size = Math.hypot(x, z);
  if (size === 0) return state.position;
  const stepX = (x / size) * speed * seconds;
  const stepZ = (z / size) * speed * seconds;

  const afterX = tryStep(state.position, stepX, 0, state.feetY);
  return tryStep(afterX, 0, stepZ, state.feetY);
}

/**
 * Moves a character for a short time. "speed" is in steps per second, from the
 * character's role (SPEC 3.2).
 */
export function step(
  state: MoverState,
  input: MoveInput,
  speed: number,
  seconds: number,
): MoverState {
  if (state.climb) return continueClimb(state.climb, seconds);
  const climb = startClimb(state, input);
  if (climb) return continueClimb(climb, 0);

  let verticalSpeed = state.verticalSpeed;
  if (input.jump && onGround(state)) verticalSpeed = jumpSpeed;

  const position = walk(state, input, speed, seconds);
  let feetY = Math.max(state.feetY, supportHeight(position, state.feetY));

  verticalSpeed -= gravity.jumpsStepsPerSecondSquared * seconds;
  feetY += verticalSpeed * seconds;
  const ground = supportHeight(position, Math.max(feetY, state.feetY));
  if (feetY <= ground) {
    feetY = ground;
    verticalSpeed = 0;
  }
  return { position, feetY, verticalSpeed, climb: null };
}
