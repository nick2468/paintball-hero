// One character during a game: where they are, what they carry, and what they can do.
// It holds no 3D drawing, so tests can check it.

import { fullLoad, type Character, type Load } from './characters/roster';
import {
  type HitResult,
  healedStatus,
  hitByPaintball,
  type Splash,
  type Status,
} from './combat/health';
import { launch, type Paintball, type Target } from './combat/paintballs';
import type { Point3 } from './combat/rays';
import { pullTrigger, restingTrigger, type TriggerState } from './combat/trigger';
import type { GameEvent } from './events';
import type { TeamName } from './field/layout';
import type { Point } from './geometry';
import { type MoveInput, type MoverState, startState, step } from './movement';
import { body, guns } from './settings';

export interface Fighter {
  readonly info: Character;
  readonly mover: MoverState;
  readonly yaw: number;
  readonly pitch: number;
  readonly status: Status;
  readonly load: Load;
  readonly trigger: TriggerState;
}

/** What the player does this frame. */
export interface PlayerInput extends MoveInput {
  readonly pitch: number;
  readonly shoot: boolean;
}

/** How far in front of the eyes a paintball starts, so it leaves from the gun. */
const muzzleSteps = 0.4;

export function newFighter(info: Character): Fighter {
  return {
    info,
    mover: startState(info.start),
    yaw: info.startYaw,
    pitch: 0,
    status: healedStatus(),
    load: info.load,
    trigger: restingTrigger,
  };
}

/** A character back at a spawn point, with full health, a full load and no paint (SPEC 6). */
export function respawned(f: Fighter, at: Point): Fighter {
  return {
    ...f,
    mover: startState(at),
    yaw: f.info.startYaw,
    pitch: 0,
    status: healedStatus(),
    load: fullLoad(),
    trigger: restingTrigger,
  };
}

/** Where a character's eyes are. Paintballs start here, and the player's camera sits here. */
export function eyes(f: Fighter): Point3 {
  const p = f.mover.position;
  return { x: p.x, y: f.mover.feetY + body.eyeHeightSteps, z: p.z };
}

/** A character's body, for paintballs to hit. */
export function targetOf(f: Fighter): Target {
  const p = f.mover.position;
  return {
    id: f.info.id,
    body: {
      centreX: p.x,
      centreZ: p.z,
      radius: body.radiusSteps,
      bottom: f.mover.feetY,
      top: f.mover.feetY + body.heightSteps,
    },
  };
}

/** Turns a point on the field into the character's own space (see Splash). */
function splashOn(f: Fighter, at: Point3, team: TeamName): Splash {
  const dx = at.x - f.mover.position.x;
  const dz = at.z - f.mover.position.z;
  const cos = Math.cos(-f.yaw);
  const sin = Math.sin(-f.yaw);
  return { team, x: dx * cos + dz * sin, y: at.y - f.mover.feetY, z: -dx * sin + dz * cos };
}

/**
 * The player moves, aims and shoots. Frozen players cannot do any of these.
 * "mayShoot" is false while the player carries a flag (SPEC 7.4).
 */
export function playerActs(
  f: Fighter,
  input: PlayerInput,
  mayShoot: boolean,
  time: number,
  seconds: number,
  random: () => number,
  events: GameEvent[],
  newBalls: Paintball[],
): Fighter {
  if (f.status.frozen) return f;
  const mover = step(f.mover, input, f.info.speed, seconds);
  const aimed = { ...f, mover, yaw: input.yaw, pitch: input.pitch };
  const gun = guns[f.info.gun];
  const pulled = pullTrigger(f.trigger, time, input.shoot, gun, f.load.paintballs, mayShoot);
  let load = f.load;
  if (pulled.clicks) events.push({ kind: 'click', characterId: f.info.id });
  if (pulled.fires) {
    const eye = eyes(aimed);
    const { team, id } = f.info;
    const ball = launch(team, id, eye, input.yaw, input.pitch, gun.spreadDegrees, random);
    const speed = Math.hypot(ball.velocity.x, ball.velocity.y, ball.velocity.z);
    const ahead = muzzleSteps / speed;
    const start = {
      x: eye.x + ball.velocity.x * ahead,
      y: eye.y + ball.velocity.y * ahead,
      z: eye.z + ball.velocity.z * ahead,
    };
    newBalls.push({ ...ball, position: start });
    load = { ...load, paintballs: load.paintballs - 1 };
    events.push({ kind: 'shot', characterId: f.info.id, at: start });
  }
  return { ...aimed, load, trigger: pulled.state };
}

/** A paintball hits a character: health, paint, freezing and friendly paint. */
export function applyHit(f: Fighter, ball: Paintball, at: Point3, events: GameEvent[]): Fighter {
  const result: HitResult = hitByPaintball(f.status, f.info.team, splashOn(f, at, ball.team));
  if (result.kind === 'froze') {
    events.push({ kind: 'froze', characterId: f.info.id, team: f.info.team, byTeam: ball.team });
  }
  if (result.kind === 'friendlyPaint') {
    events.push({ kind: 'friendlyPaint', shooterTeam: ball.team });
  }
  return { ...f, status: result.status };
}
