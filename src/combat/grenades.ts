// Paint grenades (SPEC 5.4). A grenade flies in an arc where the thrower aims, and bursts
// in a splash of paint as it lands (James, play test). Enemies within 3 steps lose 20%
// health, and enemies over 3 and up to 5 steps lose 10% (James, phase 13). A grenade
// never hurts teammates and never costs points. It holds no 3D drawing, so tests can
// check it.

import { supportHeight } from '../collision';
import type { TeamName } from '../field/layout';
import { distance, radians } from '../geometry';
import { runOut } from '../timing';
import { grenade, gravity as allGravity, mortar } from '../settings';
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

/** What made a burst of paint: a grenade, or a mortar shot (SPEC 18.13). */
export type BurstWeapon = 'grenade' | 'mortar';

/** A burst of paint: where it was, whose it was, and what made it. */
export interface Burst {
  readonly at: Point3;
  readonly team: TeamName;
  readonly weapon: BurstWeapon;
}

/** The splash rings of each weapon: the mortar's are twice a grenade's (SPEC 18.13). */
const burstRings: Readonly<
  Record<BurstWeapon, { nearSteps: number; nearLoss: number; farSteps: number; farLoss: number }>
> = { grenade, mortar };

/** Grenades fall at normal gravity (James, phase 14). */
const gravity = allGravity.grenadesStepsPerSecondSquared;

/**
 * The throw speed that sends a grenade the furthest throw distance on flat ground
 * (thrown at 45 degrees).
 */
const throwSpeed = Math.sqrt(gravity * grenade.throwDistanceSteps);

export function throwGrenade(
  team: TeamName,
  throwerId: string,
  from: Point3,
  yaw: number,
  pitch: number,
): Grenade {
  const up = Math.min(pitch + radians(grenade.lobDegrees), radians(grenade.steepestDegrees));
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
      bursts.push({ at: moved.position, team: moved.team, weapon: 'grenade' });
    else live.push(moved);
  }
  return { live, bursts };
}

/**
 * How much health a burst takes from a character: the near loss within the near ring, the
 * far loss within the far ring, nothing further away, and nothing from a teammate's burst.
 * A grenade takes 20% within 3 steps and 10% within 5 (SPEC 5.4 and 18.2). A mortar shot
 * takes 30% within 6 steps and 15% within 10 (18.13). Distance is along the ground. This
 * is the one burst code, for both.
 */
export function burstDamage(burst: Burst, team: TeamName, at: { x: number; z: number }): number {
  if (team === burst.team) return 0;
  const rings = burstRings[burst.weapon];
  const away = distance(at, burst.at);
  if (away <= rings.nearSteps) return rings.nearLoss;
  if (away <= rings.farSteps) return rings.farLoss;
  return 0;
}
