// The paint mortar (James, SPEC 18.13). Each team has one behind its flag. A character
// in reach picks a spot on the map, and a big paint ball flies up in a high arc and lands
// there 3 seconds later. Then the mortar takes 10 seconds to load again. The splash uses
// the grenade's burst code (src/combat/grenades.ts). It holds no 3D drawing, so tests can
// check it.

import { bases, type TeamName } from '../field/layout';
import { distance, type Point } from '../geometry';
import { mortar } from '../settings';
import { reached, runOut } from '../timing';
import type { Burst } from './grenades';
import type { Point3 } from './rays';

/** A mortar shot in the air. */
export interface MortarShot {
  readonly team: TeamName;
  /** Where it left the mortar's tube. */
  readonly from: Point3;
  /** The spot picked on the map. It lands exactly here. */
  readonly to: Point;
  readonly flownSeconds: number;
}

/** Seconds until each team's mortar has loaded. 0 means loaded. */
export type MortarLoads = Readonly<Record<TeamName, number>>;

/** Both mortars start loaded. */
export const mortarsLoaded: MortarLoads = { red: 0, blue: 0 };

/**
 * True for a team whose mortar soldier the player sent into the fight (James, play test).
 * He goes back to the mortar once he is frozen.
 */
export type MortarSoldiersAway = Readonly<Record<TeamName, boolean>>;

/** Both mortar soldiers start at their mortars. */
export const mortarSoldiersHome: MortarSoldiersAway = { red: false, blue: false };

/** True if a character standing here can use their team's mortar (question 17). */
export function inMortarReach(team: TeamName, at: Point): boolean {
  return distance(at, bases[team].mortar) <= mortar.reachSteps;
}

/** True if the team's mortar has loaded and can fire. */
export function isLoaded(loads: MortarLoads, team: TeamName): boolean {
  return runOut(loads[team]);
}

/** Whole seconds until the mortar has loaded, for the map and the messages. */
export function loadSecondsLeft(loads: MortarLoads, team: TeamName): number {
  return isLoaded(loads, team) ? 0 : Math.ceil(loads[team]);
}

/** The mortars load as time goes on. */
export function loadMortars(loads: MortarLoads, seconds: number): MortarLoads {
  return {
    red: Math.max(0, loads.red - seconds),
    blue: Math.max(0, loads.blue - seconds),
  };
}

/** A team's mortar fires at a spot: the shot leaves the tube, and the load starts. */
export function fireMortar(
  loads: MortarLoads,
  team: TeamName,
  to: Point,
): { loads: MortarLoads; shot: MortarShot } {
  const at = bases[team].mortar;
  return {
    loads: { ...loads, [team]: mortar.loadSeconds },
    shot: { team, from: { x: at.x, y: mortar.heightSteps, z: at.z }, to, flownSeconds: 0 },
  };
}

/**
 * Where a shot is in the air: straight across from the tube to the spot, and up in a high
 * arc that everyone can see (question 19). The drawing uses this.
 */
export function shotPosition(shot: MortarShot): Point3 {
  const t = Math.min(1, shot.flownSeconds / mortar.flightSeconds);
  return {
    x: shot.from.x + (shot.to.x - shot.from.x) * t,
    y: shot.from.y * (1 - t) + mortar.arcHeightSteps * 4 * t * (1 - t),
    z: shot.from.z + (shot.to.z - shot.from.z) * t,
  };
}

/** Moves every shot on. A shot lands 3 seconds after it was fired, and bursts. */
export function moveMortarShots(
  shots: readonly MortarShot[],
  seconds: number,
): { flying: MortarShot[]; bursts: Burst[] } {
  const flying: MortarShot[] = [];
  const bursts: Burst[] = [];
  for (const shot of shots) {
    const flownSeconds = shot.flownSeconds + seconds;
    if (reached(flownSeconds, mortar.flightSeconds)) {
      const at = { x: shot.to.x, y: 0, z: shot.to.z };
      bursts.push({ at, team: shot.team, weapon: 'mortar' });
    } else {
      flying.push({ ...shot, flownSeconds });
    }
  }
  return { flying, bursts };
}
