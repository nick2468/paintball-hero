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
  act,
  type PlayerInput,
  respawned,
  runnerOf,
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
import { updateOrders } from './ai/orders';
import { aiTurn, type AiState, firstAi } from './ai/team-play';
import { facing } from './movement';
import { losePointsFor, type Score, startingScore } from './points';
import { ai, body } from './settings';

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
  /** The squad leaders' orders, and what each AI player remembers (SPEC 11). */
  readonly ai: AiState;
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
    ai: firstAi,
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
  return fighters.map(runnerOf);
}

type Gifts = { fighters: readonly Fighter[]; giftTimes: Readonly<Record<string, number>> };

/**
 * A character asks a teammate for items (SPEC 7.2). The player asks the teammate they aim
 * at; an AI player asks the teammate it walked up to.
 */
function asks(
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

/** Moves the game on by a short time: the player, the AI players, paint, grenades, healing and flags. */
export function update(
  state: GameState,
  input: PlayerInput,
  seconds: number,
  random: () => number = Math.random,
  options: { readonly aiPlayers: boolean } = { aiPlayers: true },
): { state: GameState; events: GameEvent[] } {
  if (state.winner) return { state, events: [] }; // The game is over.
  const time = state.time + seconds;
  const events: GameEvent[] = [];
  const thrown = { paintballs: [] as Paintball[], grenades: [] as Grenade[] };
  const view = { fighters: state.fighters, flags: state.flags, score: state.score, time };
  // Tests of the player's own actions can switch the AI players off, so they stand still.
  // The squad leaders still check the score, so the order on the HUD stays right.
  const brains = options.aiPlayers
    ? aiTurn(view, state.ai, seconds)
    : {
        ai: { ...state.ai, orders: updateOrders(state.ai.orders, state.score, seconds) },
        decisions: new Map(),
      };
  let fighters: readonly Fighter[] = state.fighters.map((f) => {
    const own = f.info.isPlayer ? input : brains.decisions.get(f.info.id)?.input;
    if (!own) return f;
    const rules = {
      carryingFlag: carriedFlag(state.flags, f.info.id) !== null,
      extraSpreadDegrees: f.info.isPlayer ? 0 : ai.extraSpreadDegrees,
    };
    return act(f, own, rules, time, seconds, random, events, thrown);
  });
  fighters = fighters.map(atAmmoBox);
  let gifts: Gifts = { fighters, giftTimes: state.giftTimes };
  const player = fighters.find((f) => f.info.isPlayer);
  if (input.ask && player) {
    gifts = asks(
      gifts,
      player.info.id,
      aimedTeammate(player, fighters)?.info.id ?? null,
      time,
      events,
    );
  }
  for (const [id, decision] of brains.decisions) {
    if (decision.askId) gifts = asks(gifts, id, decision.askId, time, events);
  }
  fighters = gifts.fighters;
  const giftTimes = gifts.giftTimes;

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
  let after: GameState = {
    ...state,
    ...flagged.round,
    time,
    fighters,
    paintballs: flying,
    grenades: burst.grenades,
    giftTimes,
    medicHealSeconds: healing.medicHealSeconds,
    ai: brains.ai,
    winner: won?.kind === 'won' ? won.team : null,
  };
  // Frozen AI players who gave up waiting for a medic respawn (SPEC 11.5).
  for (const [id, decision] of brains.decisions) {
    if (!decision.respawn) continue;
    const r = respawn(after, id);
    after = r.state;
    events.push(...r.events);
  }
  return { state: after, events };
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
