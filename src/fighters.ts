// One character during a game: where they are, what they carry, and what they can do.
// It holds no 3D drawing, so tests can check it.

import { fullLoad, type Character, type Load } from './characters/roster';
import {
  brushedStatus,
  type HitResult,
  healedStatus,
  hitByGrenade,
  hitByPaintball,
  type Splash,
  type Status,
} from './combat/health';
import { type Burst, burstDamage, type Grenade, throwGrenade } from './combat/grenades';
import { aimDirection, launch, type Paintball, type Target } from './combat/paintballs';
import { type Point3, segmentHitsCylinder } from './combat/rays';
import { afterFiring, type GaveAwayIn } from './hiding';
import { type Brushing, canStartBrush, healedByBrush, refillAtBoxes, startBrush } from './items';
import { pullTrigger, restingTrigger, type TriggerState } from './combat/trigger';
import type { GameEvent } from './events';
import type { FlagRunner } from './flags';
import type { TeamName } from './field/layout';
import { distance, type Point } from './geometry';
import { type MoveInput, type MoverState, startState, step } from './movement';
import { body, givers, guns, movement } from './settings';
import { runOut } from './timing';

export interface Fighter {
  readonly info: Character;
  readonly mover: MoverState;
  readonly yaw: number;
  readonly pitch: number;
  readonly status: Status;
  readonly load: Load;
  readonly trigger: TriggerState;
  /** A brush being used, or null (SPEC 7.1). */
  readonly brushing: Brushing | null;
  /** The bush this character gave themselves away in by firing, or null (SPEC 7.6). */
  readonly gaveAwayIn: GaveAwayIn;
  /** True while crouching (James, play test). */
  readonly crouching: boolean;
}

/** What the player does this frame. */
export interface PlayerInput extends MoveInput {
  readonly pitch: number;
  /** Held down: the trigger. */
  readonly shoot: boolean;
  /** Pressed this frame. */
  readonly throwGrenade: boolean;
  /** Pressed this frame. */
  readonly useBrush: boolean;
  /** The ask key was pressed twice quickly, this frame (SPEC 7.2). */
  readonly ask: boolean;
  /** Pressed this frame: crouch, or stand up if crouching. */
  readonly crouch: boolean;
  /** The spot picked on the mortar's map this frame, or null (SPEC 18.13). */
  readonly fireMortarAt: Point | null;
  /** Pressed this frame: the player as squad leader switches the order (SPEC 18.14). */
  readonly switchOrder: boolean;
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
    brushing: null,
    gaveAwayIn: null,
    crouching: false,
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
    brushing: null,
    gaveAwayIn: null,
    crouching: false,
  };
}

/** A frozen character healed by a medic: full health, no paint, and the same load (SPEC 6). */
export function healedByMedic(f: Fighter): Fighter {
  return { ...f, status: healedStatus(), brushing: null };
}

/** What the flag rules, the medic and the AI need to know about a character. */
export function runnerOf(f: Fighter): FlagRunner {
  return { id: f.info.id, team: f.info.team, position: f.mover.position, frozen: f.status.frozen };
}

/** How tall a character is now: lower while crouching. */
export function heightOf(f: Fighter): number {
  return f.crouching ? body.crouchHeightSteps : body.heightSteps;
}

/** Where a character's eyes are. Paintballs start here, and the player's camera sits here. */
export function eyes(f: Fighter): Point3 {
  const p = f.mover.position;
  const eyeHeight = f.crouching ? body.crouchEyeHeightSteps : body.eyeHeightSteps;
  return { x: p.x, y: f.mover.feetY + eyeHeight, z: p.z };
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
      top: f.mover.feetY + heightOf(f),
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

/** A brush in use counts down. When it is done, it heals 10% and cleans the paint. */
function brushOn(f: Fighter, seconds: number, events: GameEvent[]): Fighter {
  if (!f.brushing) return f;
  if (f.status.frozen) return { ...f, brushing: null }; // Freezing stops the brush.
  const secondsLeft = f.brushing.secondsLeft - seconds;
  if (!runOut(secondsLeft)) return { ...f, brushing: { secondsLeft } };
  events.push({ kind: 'brushed', characterId: f.info.id });
  const status = brushedStatus(f.status, healedByBrush(f.status.health));
  return { ...f, status, brushing: null };
}

/** What a character may do this frame. */
export interface ActRules {
  /** True while the character carries a flag (SPEC 7.4). */
  readonly carryingFlag: boolean;
  /** More spread on every shot. AI players have some, because their aim is not perfect (SPEC 11.3). */
  readonly extraSpreadDegrees: number;
}

/**
 * A character moves, aims, shoots, throws and uses brushes. The player's input comes from
 * the keys and the AI's from src/ai/brain.ts. Frozen characters cannot do any of these.
 * A flag carrier cannot shoot, throw or use a brush (SPEC 7.4). While a brush is in use,
 * the character can move but cannot shoot or throw (SPEC 7.1).
 */
export function act(
  before: Fighter,
  input: PlayerInput,
  rules: ActRules,
  time: number,
  seconds: number,
  random: () => number,
  events: GameEvent[],
  out: { paintballs: Paintball[]; grenades: Grenade[] },
): Fighter {
  let f = brushOn(before, seconds, events);
  if (f.status.frozen) return f;
  // Tap the crouch key to crouch, and again to stand up. Crouching walks at half speed.
  const crouching = input.crouch ? !f.crouching : f.crouching;
  const speed = f.info.speed * (crouching ? movement.crouchSpeedFactor : 1);
  const mover = step(f.mover, input, speed, seconds);
  f = { ...f, mover, yaw: input.yaw, pitch: input.pitch, crouching };
  const { team, id } = f.info;
  const busy = rules.carryingFlag || f.brushing !== null;

  // Using a brush.
  if (
    input.useBrush &&
    canStartBrush(f.load, f.status.health, false, rules.carryingFlag, f.brushing !== null)
  ) {
    const started = startBrush(f.load);
    f = { ...f, load: started.load, brushing: started.brushing };
  }

  // Shooting.
  const gun = guns[f.info.gun];
  const pulled = pullTrigger(f.trigger, time, input.shoot, gun, f.load.paintballs, !busy);
  f = { ...f, trigger: pulled.state };
  if (pulled.clicks) events.push({ kind: 'click', characterId: id });
  if (pulled.fires) {
    const eye = eyes(f);
    const ball = launch(
      team,
      id,
      eye,
      input.yaw,
      input.pitch,
      gun.spreadDegrees + rules.extraSpreadDegrees,
      random,
    );
    const speed = Math.hypot(ball.velocity.x, ball.velocity.y, ball.velocity.z);
    const ahead = muzzleSteps / speed;
    const start = {
      x: eye.x + ball.velocity.x * ahead,
      y: eye.y + ball.velocity.y * ahead,
      z: eye.z + ball.velocity.z * ahead,
    };
    out.paintballs.push({ ...ball, position: start });
    f = {
      ...f,
      load: { ...f.load, paintballs: f.load.paintballs - 1 },
      gaveAwayIn: afterFiring(mover.position),
    };
    events.push({ kind: 'shot', characterId: id, at: start });
  }

  // Throwing a grenade.
  if (input.throwGrenade && !busy && f.load.grenades > 0) {
    out.grenades.push(throwGrenade(team, id, eyes(f), input.yaw, input.pitch));
    f = {
      ...f,
      load: { ...f.load, grenades: f.load.grenades - 1 },
      gaveAwayIn: afterFiring(mover.position),
    };
    events.push({ kind: 'threw', characterId: id });
  }
  return f;
}

/** Every character fills up at their own ammo box and grenade box (SPEC 7.3 and 18.3). */
export function atBoxes(f: Fighter): Fighter {
  if (f.status.frozen) return f;
  const load = refillAtBoxes(f.info.team, f.mover.position, f.load);
  return load === f.load ? f : { ...f, load };
}

/**
 * The teammate the player is aiming at, within the ask distance (SPEC 7.2), or null.
 * The aiming dot looks along the player's aim from their eyes.
 */
export function aimedTeammate(asker: Fighter, everyone: readonly Fighter[]): Fighter | null {
  const from = eyes(asker);
  const d = aimDirection(asker.yaw, asker.pitch);
  const reach = givers.askDistanceSteps;
  const to = { x: from.x + d.x * reach, y: from.y + d.y * reach, z: from.z + d.z * reach };
  return firstTeammateAlong(asker, from, to, everyone);
}

/**
 * How much wider than their body a teammate counts: a gap of "steps" all round, plus
 * "perStep" for each step they are from the start of the line (a cone, for gun spread).
 */
export interface Gap {
  readonly steps: number;
  readonly perStep: number;
}

/**
 * The first of "me"'s teammates on the straight line from "from" to "to", or null. Used
 * for asking a teammate (SPEC 7.2), and so AI players do not shoot a teammate (18.10).
 */
export function firstTeammateAlong(
  me: Fighter,
  from: Point3,
  to: Point3,
  everyone: readonly Fighter[],
  gap: Gap = { steps: 0, perStep: 0 },
): Fighter | null {
  let best: { f: Fighter; t: number } | null = null;
  for (const other of everyone) {
    if (other.info.id === me.info.id || other.info.team !== me.info.team) continue;
    const b = targetOf(other).body;
    const away = distance(from, other.mover.position);
    const wider = gap.steps + away * gap.perStep;
    const body = { ...b, radius: b.radius + wider, top: b.top + wider };
    const t = segmentHitsCylinder(from, to, body);
    if (t !== null && (best === null || t < best.t)) best = { f: other, t };
  }
  return best?.f ?? null;
}

/** A grenade bursts: it takes health from enemies near it, and leaves paint on them. */
export function applyBurst(f: Fighter, burst: Burst, events: GameEvent[]): Fighter {
  const damage = burstDamage(burst, f.info.team, f.mover.position);
  if (damage <= 0) return f;
  const p = f.mover.position;
  const at = { x: p.x, y: f.mover.feetY + heightOf(f) * 0.3, z: p.z };
  const result = hitByGrenade(f.status, f.info.team, splashOn(f, at, burst.team), damage);
  if (result.kind === 'froze') {
    events.push({ kind: 'froze', characterId: f.info.id, team: f.info.team, byTeam: burst.team });
  }
  return { ...f, status: result.status };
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
