// The whole game: every character, the paintballs in the air, the points and the flags.
// Each frame it moves everything on and reports what happened. It holds no 3D drawing,
// so tests can check it.

import { makeTeams } from './characters/roster';
import { fly, type Paintball } from './combat/paintballs';
import type { GameEvent } from './events';
import {
  applyHit,
  type Fighter,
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
  const newBalls: Paintball[] = [];
  let fighters = state.fighters.map((f) => {
    if (!f.info.isPlayer) return f;
    const mayShoot = carriedFlag(state.flags, f.info.id) === null;
    return playerActs(f, input, mayShoot, time, seconds, random, events, newBalls);
  });

  const targets = fighters.map(targetOf);
  const { flying, landed } = fly([...state.paintballs, ...newBalls], seconds, targets);
  for (const { ball, at, characterId } of landed) {
    events.push({ kind: 'splat', at, team: ball.team, characterId });
    if (characterId) {
      fighters = fighters.map((f) =>
        f.info.id === characterId ? applyHit(f, ball, at, events) : f,
      );
    }
  }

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
