// Paint grenades (SPEC 5.4). A grenade flies in an arc where the thrower aims, lands, and
// 3 seconds later bursts in a splash of paint. Enemies close by lose health. A grenade
// never hurts teammates and never costs points. It holds no 3D drawing, so tests can
// check it.

import { supportHeight } from '../collision';
import type { TeamName } from '../field/layout';
import { distance, radians } from '../geometry';
import { runOut } from '../timing';
import { grenade, gravity as allGravity } from '../settings';
import { aimDirection, stopperBoxes } from './paintballs';
import { type Point3, segmentHitsBox } from './rays';

export interface Grenade {
  readonly team: TeamName;
  readonly throwerId: string;
  readonly position: Point3;
  readonly velocity: Point3;
  /** Null while flying. After landing, the seconds left before it bursts. */
  readonly fuseLeft: number | null;
}

/** A grenade burst: where it was and whose it was. */
export interface Burst {
  readonly at: Point3;
  readonly team: TeamName;
}

/** Grenades fall at normal gravity (James, phase 14). */
const gravity = allGravity.grenadesStepsPerSecondSquared;

/**
 * The throw speed that sends a grenade the furthest throw distance on flat ground
 * (thrown at 45 degrees).
 */
const throwSpeed = Math.sqrt(gravity * grenade.throwDistanceSteps);
/** A grenade is lobbed: it leaves this many degrees above the aim, up to 60 degrees up. */
export const lobDegrees = 25;
const steepestDegrees = 60;

export function throwGrenade(
  team: TeamName,
  throwerId: string,
  from: Point3,
  yaw: number,
  pitch: number,
): Grenade {
  const up = Math.min(pitch + radians(lobDegrees), radians(steepestDegrees));
  const d = aimDirection(yaw, up);
  return {
    team,
    throwerId,
    position: from,
    velocity: { x: d.x * throwSpeed, y: d.y * throwSpeed, z: d.z * throwSpeed },
    fuseLeft: null,
  };
}

/** Moves one grenade on: flying, falling, landing, and counting down. */
function moveGrenade(g: Grenade, seconds: number): Grenade {
  if (g.fuseLeft !== null) return { ...g, fuseLeft: g.fuseLeft - seconds };
  let velocity = { ...g.velocity, y: g.velocity.y - gravity * seconds };
  const from = g.position;
  let to = {
    x: from.x + velocity.x * seconds,
    y: from.y + velocity.y * seconds,
    z: from.z + velocity.z * seconds,
  };
  // Hitting the side of something stops it going forward. It drops straight down.
  if (stopperBoxes.some((box) => segmentHitsBox(from, to, box) !== null)) {
    velocity = { x: 0, y: Math.min(velocity.y, 0), z: 0 };
    to = { x: from.x, y: from.y + velocity.y * seconds, z: from.z };
  }
  // Landing on the ground, or on top of something.
  const ground = supportHeight({ x: to.x, z: to.z }, from.y);
  if (to.y <= ground) {
    return {
      ...g,
      position: { ...to, y: ground },
      velocity: { x: 0, y: 0, z: 0 },
      fuseLeft: grenade.fuseSeconds,
    };
  }
  return { ...g, position: to, velocity };
}

/** Moves every grenade on, and reports the ones that burst. */
export function moveGrenades(
  grenades: readonly Grenade[],
  seconds: number,
): { live: Grenade[]; bursts: Burst[] } {
  const live: Grenade[] = [];
  const bursts: Burst[] = [];
  for (const g of grenades) {
    const moved = moveGrenade(g, seconds);
    if (moved.fuseLeft !== null && runOut(moved.fuseLeft))
      bursts.push({ at: moved.position, team: moved.team });
    else live.push(moved);
  }
  return { live, bursts };
}

/**
 * How much health a burst takes from a character (SPEC 5.4): 35% from 0 to 3 steps away,
 * 25% from over 3 up to 5 steps, nothing further away, and nothing from a teammate's
 * grenade. Distance is measured along the ground.
 */
export function burstDamage(burst: Burst, team: TeamName, at: { x: number; z: number }): number {
  if (team === burst.team) return 0;
  const away = distance(at, burst.at);
  if (away <= grenade.nearSteps) return grenade.nearLoss;
  if (away <= grenade.farSteps) return grenade.farLoss;
  return 0;
}
