// Capture the flag (SPEC 8 and 9). Where each flag is, and what happens to it each frame.
// It holds no 3D drawing, so tests can check it.

import { areaBorders, bases, flagCircleRadius, type TeamName, teams } from './field/layout';
import { distance, type Point } from './geometry';
import { addWon, flagPointsBack, losePointsFor, otherTeam, pointsFor, type Score } from './points';
import { flag, game } from './settings';
import { reached } from './timing';

/** Where a flag is. "pointsMoved" is how many points moved when it left its pole. */
export type FlagState =
  | { readonly where: 'pole' }
  | { readonly where: 'carried'; readonly carrierId: string; readonly pointsMoved: number }
  | {
      readonly where: 'ground';
      readonly at: Point;
      readonly groundSeconds: number;
      readonly pointsMoved: number;
    };

/** Each team's own flag. */
export type Flags = Readonly<Record<TeamName, FlagState>>;

export const flagsAtHome: Flags = { red: { where: 'pole' }, blue: { where: 'pole' } };

/** What the flag rules need to know about each character. */
export interface FlagRunner {
  readonly id: string;
  readonly team: TeamName;
  readonly position: Point;
  readonly frozen: boolean;
}

export type FlagEvent =
  | { readonly kind: 'flagTaken'; readonly flag: TeamName; readonly by: string }
  | { readonly kind: 'flagDropped'; readonly flag: TeamName }
  | { readonly kind: 'flagPickedUp'; readonly flag: TeamName; readonly by: string }
  | { readonly kind: 'flagHome'; readonly flag: TeamName }
  | { readonly kind: 'capture'; readonly team: TeamName }
  | { readonly kind: 'won'; readonly team: TeamName };

export interface FlagRound {
  readonly flags: Flags;
  /** Seconds each character has stood in the enemy flag circle, in a row (SPEC 9.1). */
  readonly pickUpSeconds: Readonly<Record<string, number>>;
  readonly score: Score;
  /** The points each team has won in this game (SPEC 18.11). */
  readonly won: Score;
  readonly captures: Readonly<Record<TeamName, number>>;
}

/** The flag a character carries, if any. */
export function carriedFlag(flags: Flags, characterId: string): TeamName | null {
  for (const team of teams) {
    const f = flags[team];
    if (f.where === 'carried' && f.carrierId === characterId) return team;
  }
  return null;
}

function inFlagCircle(team: TeamName, at: Point): boolean {
  return distance(at, bases[team].flagPole) <= flagCircleRadius;
}

/** True if a spot is in a team's flag area (SPEC 4.1): red 13 to 35, blue 85 to 107. */
export function inFlagArea(team: TeamName, at: Point): boolean {
  return team === 'red'
    ? at.x >= areaBorders.farRedEnd && at.x <= areaBorders.redFlagEnd
    : at.x >= areaBorders.noMansLandEnd && at.x <= areaBorders.blueFlagEnd;
}

/**
 * Where a team spawns (SPEC 9.2): its far spawn point while an enemy who is not frozen
 * stands in its flag area, and its normal spawn point otherwise.
 */
export function spawnPointFor(team: TeamName, runners: readonly FlagRunner[]): Point {
  const invaded = runners.some((r) => r.team !== team && !r.frozen && inFlagArea(team, r.position));
  return invaded ? bases[team].farSpawn : bases[team].normalSpawn;
}

/** Moves the flags on by a short time, following the rules in SPEC 9. */
export function updateFlags(
  round: FlagRound,
  runners: readonly FlagRunner[],
  seconds: number,
): { round: FlagRound; events: FlagEvent[] } {
  const events: FlagEvent[] = [];
  const flags: Record<TeamName, FlagState> = { ...round.flags };
  let score = round.score;
  let won = round.won;
  const captures = { ...round.captures };
  const byId = new Map(runners.map((r) => [r.id, r]));
  const carrying = (id: string) => carriedFlag(flags, id) !== null;

  const sendHome = (team: TeamName, pointsBack: number) => {
    score = flagPointsBack(score, team, pointsBack);
    flags[team] = { where: 'pole' };
    events.push({ kind: 'flagHome', flag: team });
  };

  for (const team of teams) {
    const f = flags[team];
    // A carrier who freezes drops the flag where they stand (SPEC 9.4).
    if (f.where === 'carried') {
      const carrier = byId.get(f.carrierId);
      if (!carrier || carrier.frozen) {
        const at = carrier?.position ?? bases[team].flagPole;
        flags[team] = { where: 'ground', at, groundSeconds: 0, pointsMoved: f.pointsMoved };
        events.push({ kind: 'flagDropped', flag: team });
      }
      continue;
    }
    if (f.where !== 'ground') continue;
    // Anyone can pick up a dropped flag by touching it. There is no wait (SPEC 9.4).
    const toucher = runners.find(
      (r) => !r.frozen && !carrying(r.id) && distance(r.position, f.at) <= flag.touchReachSteps,
    );
    if (toucher) {
      flags[team] = { where: 'carried', carrierId: toucher.id, pointsMoved: f.pointsMoved };
      events.push({ kind: 'flagPickedUp', flag: team, by: toucher.id });
      continue;
    }
    // Nobody picked it up in time, so it goes back to its pole, and the points go back.
    const groundSeconds = f.groundSeconds + seconds;
    if (reached(groundSeconds, flag.droppedGoesHomeSeconds)) sendHome(team, f.pointsMoved);
    else flags[team] = { ...f, groundSeconds };
  }

  // Taking a flag from its pole: stay in its flag circle for 10 seconds in a row (SPEC 9.1).
  const pickUpSeconds: Record<string, number> = {};
  for (const r of runners) {
    const enemyFlag = otherTeam(r.team);
    const waiting =
      !r.frozen &&
      !carrying(r.id) &&
      flags[enemyFlag].where === 'pole' &&
      inFlagCircle(enemyFlag, r.position);
    if (!waiting) continue;
    const total = (round.pickUpSeconds[r.id] ?? 0) + seconds;
    if (reached(total, flag.pickUpSeconds)) {
      const taken = losePointsFor(score, enemyFlag, 'flagTaken');
      score = taken.score;
      flags[enemyFlag] = { where: 'carried', carrierId: r.id, pointsMoved: taken.moved };
      events.push({ kind: 'flagTaken', flag: enemyFlag, by: r.id });
    } else {
      pickUpSeconds[r.id] = total;
    }
  }

  // Carrying a flag into your own flag circle (SPEC 9.3 and 9.4).
  for (const team of teams) {
    const f = flags[team];
    if (f.where !== 'carried') continue;
    const carrier = byId.get(f.carrierId);
    if (!carrier || !inFlagCircle(carrier.team, carrier.position)) continue;
    if (carrier.team === team) {
      // Your own flag, carried home: it goes back on its pole, and the points go back.
      sendHome(team, f.pointsMoved);
    } else {
      // The enemy flag: a capture. The points stay with the capturing team, and count as
      // points it won (SPEC 18.11).
      flags[team] = { where: 'pole' };
      won = addWon(won, carrier.team, pointsFor.flagTaken); // In full (James, 18.11).
      captures[carrier.team] += 1;
      events.push({ kind: 'capture', team: carrier.team });
      if (captures[carrier.team] >= game.capturesToWin) {
        events.push({ kind: 'won', team: carrier.team });
      }
    }
  }

  return { round: { flags, pickUpSeconds, score, won, captures }, events };
}
