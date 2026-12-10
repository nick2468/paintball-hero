// Items and healing (SPEC 6, 7 and 18.3): asking a giver for items, the ammo box and the
// grenade box, brushes, and the medic healing frozen teammates. It holds no 3D drawing, so tests can check it.

import type { Load, Role } from './characters/roster';
import { bases, type TeamName } from './field/layout';
import type { FlagRunner } from './flags';
import { distance, type Point } from './geometry';
import { brush, givers, health, load, medicHeal } from './settings';
import { reached } from './timing';

/**
 * What each role gives (SPEC 7.2 and 18.2). The squad leader and the soldiers give
 * nothing.
 */
export function giftFrom(role: Role, receiver: Load): Load | null {
  switch (role) {
    case 'supportGunner':
      return withPaintballs(receiver, givers.supportGunnerPaintballs);
    case 'medic':
      return { ...receiver, brushes: load.mostBrushes };
    case 'squadLeader':
    case 'rifleman':
    case 'subMachineGunner':
    case 'mortarSoldier':
      return null;
  }
}

/** Adds paintballs, never going over the most a character can carry. */
function withPaintballs(receiver: Load, more: number): Load {
  return { ...receiver, paintballs: Math.min(receiver.paintballs + more, load.mostPaintballs) };
}

/** The giver, as the item rules need it. */
export interface Giver {
  readonly id: string;
  readonly role: Role;
  readonly frozen: boolean;
}

export type AskResult =
  | { readonly kind: 'given'; readonly load: Load }
  | { readonly kind: 'frozen' }
  | { readonly kind: 'wait'; readonly seconds: number }
  | { readonly kind: 'full' }
  | { readonly kind: 'givesNothing' };

/** The key for the wait timer of one receiver and one giver (SPEC 7.2). */
export function giftKey(receiverId: string, giverId: string): string {
  return `${receiverId}>${giverId}`;
}

/**
 * A character asks a teammate giver for their item (SPEC 7.2).
 * - lastGiftAt: when this giver last gave this receiver something, in game seconds.
 * - now: the game time now.
 * The wait timer only starts when something is really given.
 */
export function askGiver(
  receiver: Load,
  giver: Giver,
  lastGiftAt: number | undefined,
  now: number,
): AskResult {
  const gift = giftFrom(giver.role, receiver);
  if (!gift) return { kind: 'givesNothing' };
  if (giver.frozen) return { kind: 'frozen' };
  if (lastGiftAt !== undefined && now - lastGiftAt < givers.waitSeconds) {
    return { kind: 'wait', seconds: Math.ceil(givers.waitSeconds - (now - lastGiftAt)) };
  }
  const same =
    gift.paintballs === receiver.paintballs &&
    gift.grenades === receiver.grenades &&
    gift.brushes === receiver.brushes;
  if (same) return { kind: 'full' };
  return { kind: 'given', load: gift };
}

/**
 * The team's boxes fill a character up, with no wait: the ammo box fills paintballs
 * (SPEC 7.3), and the grenade box fills grenades (SPEC 18.3).
 */
export function refillAtBoxes(team: TeamName, at: Point, carried: Load): Load {
  const { ammoBox, grenadeBox } = bases[team];
  let after = carried;
  if (distance(at, ammoBox) <= givers.ammoBoxReachSteps)
    after = { ...after, paintballs: load.mostPaintballs };
  if (distance(at, grenadeBox) <= givers.grenadeBoxReachSteps)
    after = { ...after, grenades: load.mostGrenades };
  return after;
}

/** A brush being used: how long is left (SPEC 7.1). */
export interface Brushing {
  readonly secondsLeft: number;
}

/** True if a character may start using a brush (SPEC 7.1 and 7.4). */
export function canStartBrush(
  carried: Load,
  currentHealth: number,
  frozen: boolean,
  carryingFlag: boolean,
  alreadyBrushing: boolean,
): boolean {
  return (
    carried.brushes > 0 &&
    currentHealth < health.full &&
    !frozen &&
    !carryingFlag &&
    !alreadyBrushing
  );
}

/** Starts using a brush: it is used up now, and heals when the 5 seconds are over. */
export function startBrush(carried: Load): { load: Load; brushing: Brushing } {
  return {
    load: { ...carried, brushes: carried.brushes - 1 },
    brushing: { secondsLeft: brush.useSeconds },
  };
}

/** Health after a brush: 10% more, never over 100% (SPEC 7.1). */
export function healedByBrush(currentHealth: number): number {
  return Math.min(currentHealth + brush.healPercent, health.full);
}

/** What the medic rule needs to know about each character. */
export interface Patient extends FlagRunner {
  readonly isMedic: boolean;
}

/**
 * A medic heals a frozen teammate by standing within 2 steps for 3 seconds (SPEC 6).
 * Returns the new healing times, and the characters who are healed now.
 */
export function medicsHeal(
  healSeconds: Readonly<Record<string, number>>,
  everyone: readonly Patient[],
  seconds: number,
): { healSeconds: Record<string, number>; healed: string[] } {
  const next: Record<string, number> = {};
  const healed: string[] = [];
  for (const p of everyone) {
    if (!p.frozen) continue;
    const medicNear = everyone.some(
      (m) =>
        m.isMedic &&
        !m.frozen &&
        m.team === p.team &&
        m.id !== p.id &&
        distance(m.position, p.position) <= medicHeal.reachSteps,
    );
    if (!medicNear) continue;
    const total = (healSeconds[p.id] ?? 0) + seconds;
    if (reached(total, medicHeal.seconds)) healed.push(p.id);
    else next[p.id] = total;
  }
  return { healSeconds: next, healed };
}
