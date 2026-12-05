// The steps of one game update that are not about moving: points, asking for items,
// firing the mortars, grenade and mortar bursts, and medics healing. src/game.ts runs them
// in order each frame. It holds no 3D drawing, so tests can check it.

import { isMortarSoldier } from './characters/roster';
import { pushApart } from './collision';
import { type Grenade, moveGrenades } from './combat/grenades';
import {
  fireMortar,
  inMortarReach,
  isLoaded,
  loadMortars,
  type MortarLoads,
  type MortarShot,
  type MortarSoldiersAway,
  moveMortarShots,
} from './combat/mortar';
import type { GameEvent } from './events';
import { applyBurst, type Fighter, healedByMedic, type PlayerInput, runnerOf } from './fighters';
import { carriedFlag, type Flags, type FlagRunner } from './flags';
import type { TeamName } from './field/layout';
import { askGiver, giftKey, medicsHeal } from './items';
import {
  addWon,
  losePointsFor,
  otherTeam,
  pointsFor,
  type PointsReason,
  type Score,
} from './points';

/** The points of a game: each team's points now, and the points each team has won. */
export interface Tally {
  readonly score: Score;
  readonly won: Score;
}

/**
 * Moves points for the things that happened (SPEC 8), and adds them to the points the
 * other team won (18.11). Flag points move in src/flags.ts.
 */
export function scored(tally: Tally, events: readonly GameEvent[]): Tally {
  let { score, won } = tally;
  const lose = (loser: TeamName, reason: PointsReason) => {
    const r = losePointsFor(score, loser, reason);
    score = r.score;
    // Points won count in full, even when the zero limit cut what moved (James, 18.11).
    won = addWon(won, otherTeam(loser), pointsFor[reason]);
  };
  for (const e of events) {
    if (e.kind === 'froze') lose(e.team, 'freeze');
    if (e.kind === 'friendlyPaint') lose(e.shooterTeam, 'friendlyPaint');
    if (e.kind === 'respawned') lose(e.team, 'respawn');
  }
  return { score, won };
}

export function runners(fighters: readonly Fighter[]): FlagRunner[] {
  return fighters.map(runnerOf);
}

export type Gifts = { fighters: readonly Fighter[]; giftTimes: Readonly<Record<string, number>> };

/**
 * A character asks a teammate for items (SPEC 7.2). The player asks the teammate they aim
 * at; an AI player asks the teammate it walked up to.
 */
export function asks(
  gifts: Gifts,
  askerId: string,
  giverId: string | null,
  time: number,
  events: GameEvent[],
): Gifts {
  const { fighters, giftTimes } = gifts;
  const me = fighters.find((f) => f.info.id === askerId);
  const giver = fighters.find((f) => f.info.id === giverId);
  if (!me || !giver || me.status.frozen) return gifts;
  const key = giftKey(me.info.id, giver.info.id);
  const asked = { id: giver.info.id, role: giver.info.role, frozen: giver.status.frozen };
  const result = askGiver(me.load, asked, giftTimes[key], time);
  events.push({ kind: 'asked', characterId: me.info.id, giverRole: giver.info.role, result });
  if (result.kind !== 'given') return { fighters, giftTimes };
  return {
    fighters: fighters.map((f) => (f === me ? { ...f, load: result.load } : f)),
    giftTimes: { ...giftTimes, [key]: time },
  };
}

/** The mortars, and their shots in the air (SPEC 18.13). */
export interface Mortars {
  readonly loads: MortarLoads;
  readonly shots: readonly MortarShot[];
  readonly soldiersAway: MortarSoldiersAway;
}

/**
 * The player aims at their team's mortar soldier and asks (Space twice): he leaves the
 * mortar to join the fight (James, play test). Gives null if the aimed character is not a
 * mortar soldier who is at his mortar, so the ask goes to givers as usual (SPEC 10).
 */
export function sendMortarSoldier(
  mortars: Mortars,
  aimed: Fighter | null,
  events: GameEvent[],
): Mortars | null {
  if (!aimed || !isMortarSoldier(aimed.info) || aimed.status.frozen) return null;
  const { team } = aimed.info;
  if (mortars.soldiersAway[team]) return null;
  events.push({ kind: 'mortarSoldierSent', team });
  return { ...mortars, soldiersAway: { ...mortars.soldiersAway, [team]: true } };
}

/** A mortar soldier who was sent away goes back to the mortar once frozen (James). */
function backToMortars(away: MortarSoldiersAway, fighters: readonly Fighter[]) {
  const frozen = (team: TeamName) =>
    fighters.some((f) => f.info.team === team && isMortarSoldier(f.info) && f.status.frozen);
  return { red: away.red && !frozen('red'), blue: away.blue && !frozen('blue') };
}

/**
 * True if a character can use their team's mortar now (SPEC 18.13): in reach, and not
 * frozen, carrying a flag or using a brush (the same as grenades, 5.4). It may still be
 * loading.
 */
export function canUseMortar(f: Fighter, flags: Flags): boolean {
  const busy = f.status.frozen || carriedFlag(flags, f.info.id) !== null || f.brushing !== null;
  return !busy && inMortarReach(f.info.team, f.mover.position);
}

/**
 * The mortars load, and characters who picked a spot on the map fire their team's mortar
 * (SPEC 18.13), if they can use it and it has loaded. One shot loads the mortar again, so
 * the rest of the team waits (question 18).
 */
export function mortarsFire(
  before: Mortars,
  fighters: readonly Fighter[],
  inputs: ReadonlyMap<string, PlayerInput>,
  flags: Flags,
  seconds: number,
  events: GameEvent[],
): Mortars {
  let loads = loadMortars(before.loads, seconds);
  const shots = [...before.shots];
  for (const f of fighters) {
    const spot = inputs.get(f.info.id)?.fireMortarAt;
    const { team } = f.info;
    if (!spot || !canUseMortar(f, flags) || !isLoaded(loads, team)) continue;
    const fired = fireMortar(loads, team, spot);
    loads = fired.loads;
    shots.push(fired.shot);
    events.push({ kind: 'mortarFired', team });
  }
  return { loads, shots, soldiersAway: backToMortars(before.soldiersAway, fighters) };
}

/**
 * Grenades and mortar shots fly, land and burst. Bursts hurt enemies nearby, with the
 * weapon's rings (SPEC 5.4 and 18.13).
 */
export function paintBursts(
  grenades: readonly Grenade[],
  mortars: Mortars,
  fighters: readonly Fighter[],
  seconds: number,
  events: GameEvent[],
): { grenades: Grenade[]; mortars: Mortars; fighters: readonly Fighter[] } {
  const thrown = moveGrenades(grenades, seconds);
  const fired = moveMortarShots(mortars.shots, seconds);
  let after = fighters;
  for (const burst of [...thrown.bursts, ...fired.bursts]) {
    events.push({ kind: 'burst', ...burst });
    after = after.map((f) => applyBurst(f, burst, events));
  }
  return {
    grenades: thrown.live,
    mortars: { ...mortars, shots: fired.flying },
    fighters: after,
  };
}

/** Medics heal frozen teammates near them (SPEC 6). */
export function medicsAtWork(
  healSeconds: Readonly<Record<string, number>>,
  fighters: readonly Fighter[],
  seconds: number,
  events: GameEvent[],
): { medicHealSeconds: Record<string, number>; fighters: readonly Fighter[] } {
  const patients = runners(fighters).map((r, i) => ({
    ...r,
    isMedic: fighters[i]?.info.role === 'medic',
  }));
  const { healSeconds: medicHealSeconds, healed } = medicsHeal(healSeconds, patients, seconds);
  for (const id of healed) events.push({ kind: 'healed', characterId: id });
  const after = fighters.map((f) => (healed.includes(f.info.id) ? healedByMedic(f) : f));
  return { medicHealSeconds, fighters: after };
}

/** Characters bump into each other instead of walking through (James, play test). */
export function bumped(fighters: readonly Fighter[]): readonly Fighter[] {
  const at = pushApart(
    fighters.map((f) => ({
      position: f.mover.position,
      feetY: f.mover.feetY,
      fixed: f.status.frozen || f.mover.climb !== null,
    })),
  );
  return fighters.map((f, i) => {
    const moved = at[i];
    return moved && moved !== f.mover.position
      ? { ...f, mover: { ...f.mover, position: moved } }
      : f;
  });
}
