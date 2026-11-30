// The whole game: every character, the paintballs in the air, the points and the flags.
// Each frame it moves everything on and reports what happened. It holds no 3D drawing,
// so tests can check it.

import { makeTeams } from './characters/roster';
import { type Grenade, moveGrenades } from './combat/grenades';
import { fly, type Paintball } from './combat/paintballs';
import type { GameEvent } from './events';
import {
  aimedTeammate,
  applyBurst,
  applyHit,
  atAmmoBox,
  type Fighter,
  healedByMedic,
  newFighter,
  playerActs,
  type PlayerInput,
  respawned,
  targetOf,
} from './fighters';
import type { TeamName } from './field/layout';
import {
  carriedFlag,
  type FlagRunner,
  type Flags,
  flagsAtHome,
  spawnPointFor,
  updateFlags,
} from './flags';
import { askGiver, giftKey, medicsHeal } from './items';
import { facing } from './movement';
import { losePointsFor, type Score, startingScore } from './points';
import { body } from './settings';

export type { GameEvent } from './events';
export { eyes, type Fighter, type PlayerInput } from './fighters';

export interface GameState {
  /** Game seconds since the start. */
  readonly time: number;
  readonly fighters: readonly Fighter[];
  readonly paintballs: readonly Paintball[];
  readonly score: Score;
  readonly captures: Readonly<Record<TeamName, number>>;
  readonly flags: Flags;
  /** Seconds each character has stood in the enemy flag circle, in a row (SPEC 9.1). */
  readonly pickUpSeconds: Readonly<Record<string, number>>;
  /** The team that made 3 captures, or null while the game goes on. */
  readonly winner: TeamName | null;
  readonly grenades: readonly Grenade[];
  /** When each giver last gave each receiver something (SPEC 7.2). See giftKey. */
  readonly giftTimes: Readonly<Record<string, number>>;
  /** How long a medic has been healing each frozen character (SPEC 6). */
  readonly medicHealSeconds: Readonly<Record<string, number>>;
}

export function newGame(): GameState {
  return {
    time: 0,
    fighters: makeTeams().map(newFighter),
    paintballs: [],
    score: startingScore,
    captures: { red: 0, blue: 0 },
    flags: flagsAtHome,
    pickUpSeconds: {},
    winner: null,
    grenades: [],
    giftTimes: {},
    medicHealSeconds: {},
  };
}

/** Moves points for the things that happened (SPEC 8). Flag points move in src/flags.ts. */
function scored(score: Score, events: readonly GameEvent[]): Score {
  let s = score;
  for (const e of events) {
    if (e.kind === 'froze') s = losePointsFor(s, e.team, 'freeze').score;
    if (e.kind === 'friendlyPaint') s = losePointsFor(s, e.shooterTeam, 'friendlyPaint').score;
    if (e.kind === 'respawned') s = losePointsFor(s, e.team, 'respawn').score;
  }
  return s;
}

function runners(fighters: readonly Fighter[]): FlagRunner[] {
  return fighters.map((f) => ({
    id: f.info.id,
    team: f.info.team,
    position: f.mover.position,
    frozen: f.status.frozen,
  }));
}

/** The player asks the teammate they aim at for items (SPEC 7.2). */
function playerAsks(
  fighters: readonly Fighter[],
  giftTimes: Readonly<Record<string, number>>,
  time: number,
  events: GameEvent[],
): { fighters: readonly Fighter[]; giftTimes: Readonly<Record<string, number>> } {
  const me = fighters.find((f) => f.info.isPlayer);
  const giver = me && !me.status.frozen ? aimedTeammate(me, fighters) : null;
  if (!me || !giver) return { fighters, giftTimes };
  const key = giftKey(me.info.id, giver.info.id);
  const asked = { id: giver.info.id, job: giver.info.job, frozen: giver.status.frozen };
  const result = askGiver(me.load, asked, giftTimes[key], time);
  events.push({ kind: 'asked', characterId: me.info.id, giverJob: giver.info.job, result });
  if (result.kind !== 'given') return { fighters, giftTimes };
  return {
    fighters: fighters.map((f) => (f === me ? { ...f, load: result.load } : f)),
    giftTimes: { ...giftTimes, [key]: time },
  };
}

/** Grenades fly, land and burst. Bursts hurt enemies nearby (SPEC 5.4). */
function grenadesBurst(
  grenades: readonly Grenade[],
  fighters: readonly Fighter[],
  seconds: number,
  events: GameEvent[],
): { grenades: Grenade[]; fighters: readonly Fighter[] } {
  const { live, bursts } = moveGrenades(grenades, seconds);
  let after = fighters;
  for (const burst of bursts) {
    events.push({ kind: 'burst', at: burst.at, team: burst.team });
    after = after.map((f) => applyBurst(f, burst, events));
  }
  return { grenades: live, fighters: after };
}

/** Medics heal frozen teammates near them (SPEC 6). */
function medicsAtWork(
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

/** Moves the game on by a short time. AI players stand still until phase 9. */
export function update(
  state: GameState,
  input: PlayerInput,
  seconds: number,
  random: () => number = Math.random,
): { state: GameState; events: GameEvent[] } {
  if (state.winner) return { state, events: [] }; // The game is over.
  const time = state.time + seconds;
  const events: GameEvent[] = [];
  const thrown = { paintballs: [] as Paintball[], grenades: [] as Grenade[] };
  let fighters: readonly Fighter[] = state.fighters.map((f) => {
    if (!f.info.isPlayer) return f;
    const rules = { carryingFlag: carriedFlag(state.flags, f.info.id) !== null };
    return playerActs(f, input, rules, time, seconds, random, events, thrown);
  });
  fighters = fighters.map(atAmmoBox);
  let giftTimes = state.giftTimes;
  if (input.ask) ({ fighters, giftTimes } = playerAsks(fighters, giftTimes, time, events));

  const targets = fighters.map(targetOf);
  const { flying, landed } = fly([...state.paintballs, ...thrown.paintballs], seconds, targets);
  for (const { ball, at, characterId } of landed) {
    events.push({ kind: 'splat', at, team: ball.team, characterId });
    if (characterId) {
      fighters = fighters.map((f) =>
        f.info.id === characterId ? applyHit(f, ball, at, events) : f,
      );
    }
  }
  const burst = grenadesBurst([...state.grenades, ...thrown.grenades], fighters, seconds, events);
  const healing = medicsAtWork(state.medicHealSeconds, burst.fighters, seconds, events);
  fighters = healing.fighters;

  const before = { ...state, score: scored(state.score, events) };
  const flagged = updateFlags(before, runners(fighters), seconds);
  events.push(...flagged.events);
  const won = flagged.events.find((e) => e.kind === 'won');
  return {
    state: {
      ...state,
      ...flagged.round,
      time,
      fighters,
      paintballs: flying,
      grenades: burst.grenades,
      giftTimes,
      medicHealSeconds: healing.medicHealSeconds,
      winner: won?.kind === 'won' ? won.team : null,
    },
    events,
  };
}

/**
 * A character respawns at their team's spawn point (SPEC 6 and 9.2): the far spawn point
 * while an enemy is in their flag area, and the normal one otherwise.
 */
export function respawn(
  state: GameState,
  characterId: string,
): { state: GameState; events: GameEvent[] } {
  const team = fighter(state, characterId).info.team;
  const at = spawnPointFor(team, runners(state.fighters));
  const fighters = state.fighters.map((f) => (f.info.id === characterId ? respawned(f, at) : f));
  const events: GameEvent[] = [{ kind: 'respawned', characterId, team }];
  return { state: { ...state, fighters, score: scored(state.score, events) }, events };
}

/**
 * A paintball from a team hits the front of a character's chest, as if it had flown into
 * them. The browser tests use this.
 */
export function paintHit(
  state: GameState,
  characterId: string,
  team: TeamName,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const fighters = state.fighters.map((f) => {
    if (f.info.id !== characterId) return f;
    const p = f.mover.position;
    const front = facing(f.yaw);
    const at = {
      x: p.x + front.x * body.radiusSteps,
      y: f.mover.feetY + body.heightSteps * 0.6,
      z: p.z + front.z * body.radiusSteps,
    };
    const ball = {
      team,
      shooterId: '',
      position: at,
      velocity: { x: 0, y: 0, z: 0 },
      ageSeconds: 0,
    };
    events.push({ kind: 'splat', at, team, characterId });
    return applyHit(f, ball, at, events);
  });
  return { state: { ...state, fighters, score: scored(state.score, events) }, events };
}

/** Finds a character by id. */
export function fighter(state: GameState, characterId: string): Fighter {
  const f = state.fighters.find((item) => item.info.id === characterId);
  if (!f) throw new Error(`No character called ${characterId}`);
  return f;
}
