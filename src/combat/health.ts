// Health, paint on characters, and freezing (SPEC 3.3, 6 and 7.5).
// It holds no 3D drawing, so tests can check it.

import type { TeamName } from '../field/layout';
import { health } from '../settings';

/** A paint splash on a character, kept in the character's own space so it moves with them. */
export interface Splash {
  readonly team: TeamName;
  /** From the character's feet: sideways, up and forward, in steps. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Status {
  /** From 0 to 100. */
  readonly health: number;
  readonly frozen: boolean;
  readonly paint: readonly Splash[];
}

/** The most splashes kept on one character. Older ones go first. */
export const mostSplashes = 24;

export const healthyStatus: Status = { health: health.full, frozen: false, paint: [] };

/** What a paintball hit did. */
export type HitResult =
  | { readonly kind: 'hurt'; readonly status: Status }
  | { readonly kind: 'froze'; readonly status: Status }
  | { readonly kind: 'friendlyPaint'; readonly status: Status }
  | { readonly kind: 'none'; readonly status: Status };

function withSplash(status: Status, splash: Splash): Status {
  return { ...status, paint: [...status.paint, splash].slice(-mostSplashes) };
}

/**
 * A character is hit by a paintball from a team (SPEC 5.3).
 * - An enemy's paint takes health and stays on the character. At 0%, they freeze.
 * - A teammate's paint takes no health, but it is friendly paint (it costs points later).
 * - A frozen character cannot be hurt more.
 */
export function hitByPaintball(
  target: Status,
  targetTeam: TeamName,
  splash: Splash,
  isPlayer: boolean,
): HitResult {
  if (target.frozen) return { kind: 'none', status: withSplash(target, splash) };
  if (splash.team === targetTeam) {
    return { kind: 'friendlyPaint', status: withSplash(target, splash) };
  }
  return loseHealth(withSplash(target, splash), lostPerHit(isPlayer));
}

/** The health one paintball hit takes. The player loses less than the AI players (SPEC 3.3). */
export function lostPerHit(isPlayer: boolean): number {
  return isPlayer ? health.playerLostPerPaintballHit : health.lostPerPaintballHit;
}

/** How many paintball hits freeze a character from full health. */
export function hitsToFreeze(isPlayer: boolean): number {
  return Math.ceil(health.full / lostPerHit(isPlayer));
}

/**
 * A grenade bursts near a character (SPEC 5.4). An enemy's grenade takes the given health
 * and leaves paint. A teammate's grenade does nothing at all: no health and no points.
 */
export function hitByGrenade(
  target: Status,
  targetTeam: TeamName,
  splash: Splash,
  amount: number,
): HitResult {
  if (splash.team === targetTeam || amount <= 0) return { kind: 'none', status: target };
  return loseHealth(withSplash(target, splash), amount);
}

/** Takes some health. Health never goes below 0. At 0, the character freezes. */
export function loseHealth(target: Status, amount: number): HitResult {
  if (target.frozen) return { kind: 'none', status: target };
  const left = Math.max(0, target.health - amount);
  const status = { ...target, health: left, frozen: left === 0 };
  return { kind: left === 0 ? 'froze' : 'hurt', status };
}

/** Health after a brush, with the paint cleaned off (SPEC 7.1). */
export function brushedStatus(target: Status, newHealth: number): Status {
  return { ...target, health: newHealth, paint: [] };
}

/** Full health and clean of paint, as after a respawn or a medic's heal (SPEC 6). */
export function healedStatus(): Status {
  return healthyStatus;
}
