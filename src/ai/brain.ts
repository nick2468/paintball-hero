// What an AI player does each frame (SPEC 11). It decides where to go (its job), where to
// look, and whether to shoot, throw a grenade or use a brush. It gives back the same kind
// of input the player gives with the keys, so the AI plays by the same rules.
// It holds no 3D drawing, so tests can check it.

import { lobDegrees } from '../combat/grenades';
import type { Point3 } from '../combat/rays';
import {
  eyes,
  type Fighter,
  firstTeammateAlong,
  heightOf,
  type PlayerInput,
  runnerOf,
} from '../fighters';
import { carriedFlag, type Flags } from '../flags';
import { distance, type Point, radians } from '../geometry';
import { isHidden } from '../hiding';
import type { Order } from '../points';
import { keysFor, yawTowards } from '../movement';
import { ai, givers, grenade, gravity, guns, paintball } from '../settings';
import { goalFor, type Member, patientOf, type Reason } from './jobs';
import { findPath } from './paths';
import { canSee } from './sight';
import {
  lowCoverNear,
  sidestep,
  standStill,
  stuckFor,
  towards,
  upTower,
  wayOffTower,
} from './steering';

/** What an AI player remembers from frame to frame. */
export interface Mind {
  readonly path: readonly Point[];
  /** The spot the path goes to. */
  readonly goal: Point | null;
  readonly reason: Reason | null;
  /** Seconds until the path is worked out again. */
  readonly replanIn: number;
  readonly lastGrenadeAt: number;
  readonly frozenSeconds: number;
  /** The AI presses and lets go of the trigger on turns, so each press fires 1 shot. */
  readonly triggerDown: boolean;
  /** Where the AI player stood last frame, and how long it has wanted to move but not. */
  readonly lastAt: Point | null;
  readonly stuckSeconds: number;
  /** Health last frame, and when the AI player was last hit, to take cover. */
  readonly lastHealth: number | null;
  readonly hitAt: number;
}

export const freshMind: Mind = {
  path: [],
  goal: null,
  reason: null,
  replanIn: 0,
  lastGrenadeAt: -Infinity,
  frozenSeconds: 0,
  triggerDown: false,
  lastAt: null,
  stuckSeconds: 0,
  lastHealth: null,
  hitAt: -Infinity,
};

export interface World {
  readonly fighters: readonly Fighter[];
  readonly flags: Flags;
  readonly order: Order;
  readonly time: number;
  /** True while the team's attackers gather to attack together (src/ai/waves.ts). */
  readonly gathering: boolean;
  /** Seconds each character has stood in the enemy flag circle, in a row (SPEC 9.1). */
  readonly pickUpSeconds: Readonly<Record<string, number>>;
}

export interface Decision {
  readonly input: PlayerInput;
  readonly mind: Mind;
  /** True when a frozen AI player gives up waiting for a medic (SPEC 11.5). */
  readonly respawn: boolean;
  /** A teammate to ask for items now, or null. */
  readonly askId: string | null;
}

/** Where the AI aims: the chest. */
const aimHeight = 1.2;

function member(f: Fighter, world: World): Member {
  return {
    ...runnerOf(f),
    place: { role: f.info.role, number: f.info.number },
    takingFlag: (world.pickUpSeconds[f.info.id] ?? 0) > 0,
    upTower: upTower(f),
    paintballs: f.load.paintballs,
    grenades: f.load.grenades,
    brushes: f.load.brushes,
  };
}

/** The spot to aim at: the target's chest, a little higher for the drop of a paintball. */
function aimPoint(from: Fighter, target: Fighter): Point3 {
  const along = distance(eyes(from), target.mover.position);
  const flight = along / paintball.speedStepsPerSecond;
  const drop = 0.5 * gravity.paintballsStepsPerSecondSquared * flight * flight;
  const p = target.mover.position;
  return { x: p.x, y: target.mover.feetY + aimHeight + drop, z: p.z };
}

/** The pitch to hit a target. */
function pitchTowards(from: Fighter, target: Fighter): number {
  const eye = eyes(from);
  const aim = aimPoint(from, target);
  return Math.atan2(aim.y - eye.y, distance(eye, aim));
}

/**
 * True if a teammate stands in the way of a shot at the target, so the AI player waits
 * until the way is clear (James, SPEC 18.10).
 */
export function teammateInTheWay(
  me: Fighter,
  target: Fighter,
  everyone: readonly Fighter[],
): boolean {
  const spread = radians(guns[me.info.gun].spreadDegrees + ai.extraSpreadDegrees);
  const gap = { steps: ai.teammateGapSteps, perStep: Math.tan(spread) };
  return firstTeammateAlong(me, eyes(me), aimPoint(me, target), everyone, gap) !== null;
}

/** The enemies this AI player can see now (SPEC 11.3). */
export function visibleEnemies(me: Fighter, everyone: readonly Fighter[]): Fighter[] {
  const looker = { eyes: eyes(me), yaw: me.yaw };
  return everyone.filter(
    (f) =>
      f.info.team !== me.info.team &&
      !f.status.frozen &&
      canSee(looker, {
        feet: { ...f.mover.position, y: f.mover.feetY },
        height: heightOf(f),
        hidden: isHidden(f.mover.position, f.gaveAwayIn),
      }),
  );
}

/**
 * A place to throw a grenade (SPEC 11.3): 3 or more enemies within 5 steps of one another,
 * 8 to 15 steps away. Gives the middle of the group, or null.
 */
export function grenadeTarget(me: Fighter, enemies: readonly Fighter[]): Point | null {
  for (const e of enemies) {
    const group = enemies.filter(
      (o) => distance(o.mover.position, e.mover.position) <= ai.grenadeGroupSteps,
    );
    if (group.length < ai.grenadeGroupSize) continue;
    const middle = {
      x: group.reduce((sum, o) => sum + o.mover.position.x, 0) / group.length,
      z: group.reduce((sum, o) => sum + o.mover.position.z, 0) / group.length,
    };
    const away = distance(me.mover.position, middle);
    if (away >= ai.grenadeNearestSteps && away <= ai.grenadeFurthestSteps) return middle;
  }
  return null;
}

/** The pitch that lobs a grenade a distance on flat ground (see src/combat/grenades.ts). */
function grenadePitch(away: number): number {
  const fraction = Math.min(1, away / grenade.throwDistanceSteps);
  return Math.asin(fraction) / 2 - radians(lobDegrees);
}

/**
 * A frozen AI player waits 20 seconds for a medic, then respawns if none is on the way. A
 * medic is on the way if it is not frozen and this player is the one it is going to heal.
 */
function whileFrozen(me: Fighter, mind: Mind, world: World, seconds: number): Decision {
  const frozenSeconds = mind.frozenSeconds + seconds;
  const everyone = world.fighters.map((f) => member(f, world));
  const medicComing = everyone.some(
    (m) =>
      m.team === me.info.team &&
      m.place.role === 'medic' &&
      !m.frozen &&
      patientOf(m, everyone)?.id === me.info.id,
  );
  return {
    input: { ...standStill, yaw: me.yaw, pitch: 0 },
    mind: { ...freshMind, frozenSeconds },
    // A frozen medic respawns at once: nobody else can heal them (James, play test).
    respawn: me.info.role === 'medic' || (frozenSeconds >= ai.frozenWaitSeconds && !medicComing),
    askId: null,
  };
}

/** Works out the path again when the goal moves, or every so often. */
function followPath(me: Fighter, mind: Mind, goal: Point, reason: Reason, seconds: number): Mind {
  const at = me.mover.position;
  const moved = mind.goal === null || distance(mind.goal, goal) > ai.arriveSteps * 2;
  let path = mind.path;
  let replanIn = mind.replanIn - seconds;
  if (moved || replanIn <= 0) {
    path = findPath(at, goal) ?? [];
    replanIn = ai.pathRefreshSeconds;
  }
  let first = path[0];
  while (first && distance(at, first) <= ai.arriveSteps) {
    path = path.slice(1);
    first = path[0];
  }
  return { ...mind, path, goal, reason, replanIn };
}

/** What an AI player does now. */
export function think(me: Fighter, mind: Mind, world: World, seconds: number): Decision {
  if (me.status.frozen) return whileFrozen(me, mind, world, seconds);
  const off = wayOffTower(me);
  if (off) {
    return {
      input: { ...standStill, ...keysFor(off.direction, off.yaw), yaw: off.yaw, pitch: 0 },
      mind: { ...mind, path: [], goal: null, frozenSeconds: 0, lastAt: null, stuckSeconds: 0 },
      respawn: false,
      askId: null,
    };
  }
  const everyone = world.fighters.map((f) => member(f, world));
  const goal = goalFor(member(me, world), world.order, world.flags, everyone, world.gathering);
  const next = followPath(me, { ...mind, frozenSeconds: 0 }, goal.to, goal.reason, seconds);
  const at = me.mover.position;
  const waypoint = next.path[0];
  const carrying = carriedFlag(world.flags, me.info.id) !== null;
  // Hit lately, next to something low: stay still and crouch behind it (James, play test).
  const hit = mind.lastHealth !== null && me.status.health < mind.lastHealth;
  const hitAt = hit ? world.time : mind.hitAt;
  const takeCover = !carrying && world.time - hitAt < ai.crouchAfterHitSeconds && lowCoverNear(at);
  // Bumped into someone on the way: step sideways to get round them.
  const wantsToMove = waypoint !== undefined && !takeCover;
  const stuckSeconds = stuckFor(mind.stuckSeconds, wantsToMove, mind.lastAt, at, seconds);
  const direction = sidestep(wantsToMove && waypoint ? towards(at, waypoint) : null, stuckSeconds);

  const enemies = carrying ? [] : visibleEnemies(me, world.fighters);
  const nearest = enemies.reduce<Fighter | null>(
    (best, e) =>
      !best || distance(at, e.mover.position) < distance(at, best.mover.position) ? e : best,
    null,
  );

  // Where to look: at the nearest enemy, along the path, or out towards No Man's Land.
  let yaw = waypoint ? yawTowards(at, waypoint) : me.info.startYaw;
  let pitch = 0;
  if (nearest) {
    yaw = yawTowards(at, nearest.mover.position);
    pitch = pitchTowards(me, nearest);
  }

  // A grenade at a group of enemies, at most once every 20 seconds.
  const groupAt = me.load.grenades > 0 ? grenadeTarget(me, enemies) : null;
  const throwNow = groupAt !== null && world.time - mind.lastGrenadeAt >= ai.grenadeWaitSeconds;
  if (throwNow && groupAt) {
    yaw = yawTowards(at, groupAt);
    pitch = grenadePitch(distance(at, groupAt));
  }

  const clear = nearest !== null && !teammateInTheWay(me, nearest, world.fighters);
  const triggerDown = clear && !throwNow && !mind.triggerDown;
  const hurt = me.status.health < ai.brushBelowHealth && me.load.brushes > 0;
  const giver = goal.askId ? world.fighters.find((f) => f.info.id === goal.askId) : undefined;
  const nearGiver =
    giver !== undefined && distance(at, giver.mover.position) <= givers.askDistanceSteps;

  return {
    input: {
      ...standStill,
      ...keysFor(direction, yaw),
      yaw,
      pitch,
      shoot: triggerDown,
      throwGrenade: throwNow,
      useBrush: hurt && enemies.length === 0 && me.brushing === null,
      crouch: takeCover !== me.crouching, // A tap changes between crouching and standing.
    },
    mind: {
      ...next,
      triggerDown,
      lastGrenadeAt: throwNow ? world.time : mind.lastGrenadeAt,
      lastAt: at,
      stuckSeconds,
      lastHealth: me.status.health,
      hitAt,
    },
    respawn: false,
    askId: nearGiver ? (goal.askId ?? null) : null,
  };
}
