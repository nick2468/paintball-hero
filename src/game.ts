// The whole game: every character, the paintballs in the air, the points and the flags.
// Each frame it moves everything on and reports what happened. It holds no 3D drawing,
// so tests can check it.

import { type GameOptions, makeTeams, startingOptions } from './characters/roster';
import type { Grenade } from './combat/grenades';
import { mortarSoldiersHome, mortarsLoaded } from './combat/mortar';
import { fly, type Paintball } from './combat/paintballs';
import type { GameEvent } from './events';
import {
  aimedTeammate,
  applyHit,
  atBoxes,
  type Fighter,
  newFighter,
  act,
  type PlayerInput,
  respawned,
  targetOf,
} from './fighters';
import {
  asks,
  bumped,
  type Gifts,
  medicsAtWork,
  type Mortars,
  mortarsFire,
  paintBursts,
  runners,
  scored,
  sendMortarSoldier,
} from './game-steps';
import type { TeamName } from './field/layout';
import { carriedFlag, type Flags, flagsAtHome, spawnPointFor, updateFlags } from './flags';
import { switchOrder, teamLedByPlayer, updateOrders } from './ai/orders';
import { aiTurn, type AiState, firstAi } from './ai/team-play';
import { facing } from './movement';
import {
  noPointsWon,
  type Score,
  secondsLeft,
  startingScore,
  timeUpWinner,
  type Winner,
} from './points';
import { ai, body } from './settings';

export type { GameEvent } from './events';
export { eyes, type Fighter, type PlayerInput } from './fighters';

export interface GameState {
  /** Game seconds since the start. */
  readonly time: number;
  readonly fighters: readonly Fighter[];
  readonly paintballs: readonly Paintball[];
  readonly score: Score;
  /** The points each team has won in this game, never taken away (SPEC 18.11). */
  readonly won: Score;
  readonly captures: Readonly<Record<TeamName, number>>;
  readonly flags: Flags;
  /** Seconds each character has stood in the enemy flag circle, in a row (SPEC 9.1). */
  readonly pickUpSeconds: Readonly<Record<string, number>>;
  /**
   * Who won: the team that made 3 captures, or when the time ran out, the team with more
   * points, or 'tie'. Null while the game goes on (SPEC 2 and 9.3).
   */
  readonly winner: Winner | null;
  readonly grenades: readonly Grenade[];
  /** The mortars' loads, and their shots in the air (SPEC 18.13). */
  readonly mortars: Mortars;
  /** When each giver last gave each receiver something (SPEC 7.2). See giftKey. */
  readonly giftTimes: Readonly<Record<string, number>>;
  /** How long a medic has been healing each frozen character (SPEC 6). */
  readonly medicHealSeconds: Readonly<Record<string, number>>;
  /** The squad leaders' orders, and what each AI player remembers (SPEC 11). */
  readonly ai: AiState;
}

/** A new game, with the teams made from the game options (SPEC 18.14). */
export function newGame(options: GameOptions = startingOptions): GameState {
  return {
    time: 0,
    fighters: makeTeams(options).map(newFighter),
    paintballs: [],
    score: startingScore,
    won: noPointsWon,
    captures: { red: 0, blue: 0 },
    flags: flagsAtHome,
    pickUpSeconds: {},
    winner: null,
    grenades: [],
    mortars: { loads: mortarsLoaded, shots: [], soldiersAway: mortarSoldiersHome },
    giftTimes: {},
    medicHealSeconds: {},
    ai: firstAi,
  };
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
  const view = {
    fighters: state.fighters,
    flags: state.flags,
    score: state.score,
    time,
    pickUpSeconds: state.pickUpSeconds,
    mortars: state.mortars,
  };
  // Tests of the player's own actions can switch the AI players off, so they stand still.
  // The squad leaders still check the score, so the order on the HUD stays right.
  const ledByPlayer = teamLedByPlayer(state.fighters);
  const thought = options.aiPlayers
    ? aiTurn(view, state.ai, seconds)
    : {
        ai: {
          ...state.ai,
          orders: updateOrders(state.ai.orders, state.score, seconds, ledByPlayer),
        },
        decisions: new Map(),
      };
  // The player as squad leader switches the order with O (James, SPEC 18.14).
  const brains =
    input.switchOrder && ledByPlayer
      ? {
          ...thought,
          ai: { ...thought.ai, orders: switchOrder(thought.ai.orders, ledByPlayer) },
        }
      : thought;
  const inputs = new Map<string, PlayerInput>();
  let fighters: readonly Fighter[] = state.fighters.map((f) => {
    const own = f.info.isPlayer ? input : brains.decisions.get(f.info.id)?.input;
    if (!own) return f;
    inputs.set(f.info.id, own);
    const rules = {
      carryingFlag: carriedFlag(state.flags, f.info.id) !== null,
      extraSpreadDegrees: f.info.isPlayer ? 0 : ai.extraSpreadDegrees,
    };
    return act(f, own, rules, time, seconds, random, events, thrown);
  });
  fighters = bumped(fighters).map(atBoxes);
  let gifts: Gifts = { fighters, giftTimes: state.giftTimes };
  const player = fighters.find((f) => f.info.isPlayer);
  let mortars = state.mortars;
  if (input.ask && player) {
    // Asking the mortar soldier sends him into the fight (James, play test).
    const aimed = aimedTeammate(player, fighters);
    const sent = sendMortarSoldier(mortars, aimed, events);
    if (sent) mortars = sent;
    else gifts = asks(gifts, player.info.id, aimed?.info.id ?? null, time, events);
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
  const loaded = mortarsFire(mortars, fighters, inputs, state.flags, seconds, events);
  const grenades = [...state.grenades, ...thrown.grenades];
  const burst = paintBursts(grenades, loaded, fighters, seconds, events);
  const healing = medicsAtWork(state.medicHealSeconds, burst.fighters, seconds, events);
  fighters = healing.fighters;

  const before = { ...state, ...scored(state, events) };
  const flagged = updateFlags(before, runners(fighters), seconds);
  events.push(...flagged.events);
  const won = flagged.events.find((e) => e.kind === 'won');
  let winner: Winner | null = won?.kind === 'won' ? won.team : null;
  if (!winner && secondsLeft(time) === 0) {
    // Time is up. The team with more points wins (SPEC 2).
    winner = timeUpWinner(flagged.round.score);
    events.push(winner === 'tie' ? { kind: 'tie' } : { kind: 'won', team: winner });
  }
  let after: GameState = {
    ...state,
    ...flagged.round,
    time,
    fighters,
    paintballs: flying,
    grenades: burst.grenades,
    mortars: burst.mortars,
    giftTimes,
    medicHealSeconds: healing.medicHealSeconds,
    ai: brains.ai,
    winner,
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
  return { state: { ...state, fighters, ...scored(state, events) }, events };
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
  return { state: { ...state, fighters, ...scored(state, events) }, events };
}

/** Finds a character by id. */
export function fighter(state: GameState, characterId: string): Fighter {
  const f = state.fighters.find((item) => item.info.id === characterId);
  if (!f) throw new Error(`No character called ${characterId}`);
  return f;
}
