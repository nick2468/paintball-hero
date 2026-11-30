// The game's state, and what happens each frame. It joins up movement, guns, paintballs
// and health. It holds no 3D drawing, so tests can check it.

import { fullLoad, makeTeams, type Character, type Load } from './characters/roster';
import {
  type HitResult,
  healedStatus,
  hitByPaintball,
  type Splash,
  type Status,
} from './combat/health';
import { fly, launch, type Paintball, type Target } from './combat/paintballs';
import type { Point3 } from './combat/rays';
import { pullTrigger, restingTrigger, type TriggerState } from './combat/trigger';
import { bases, type TeamName } from './field/layout';
import { facing, type MoveInput, type MoverState, startState, step } from './movement';
import { losePointsFor, type Score, startingScore } from './points';
import { body, guns } from './settings';

/** One character during a game. */
export interface Fighter {
  readonly info: Character;
  readonly mover: MoverState;
  readonly yaw: number;
  readonly pitch: number;
  readonly status: Status;
  readonly load: Load;
  readonly trigger: TriggerState;
}

export interface GameState {
  /** Game seconds since the start. */
  readonly time: number;
  readonly fighters: readonly Fighter[];
  readonly paintballs: readonly Paintball[];
  readonly score: Score;
  /** Captures for each team (SPEC 9.3). Phase 7 counts them. */
  readonly captures: Readonly<Record<TeamName, number>>;
}

/** Things that happened, for sounds, pictures and (later) points. */
export type GameEvent =
  | { readonly kind: 'shot'; readonly characterId: string; readonly at: Point3 }
  | { readonly kind: 'click'; readonly characterId: string }
  | {
      readonly kind: 'splat';
      readonly at: Point3;
      readonly team: TeamName;
      readonly characterId: string | null;
    }
  | {
      readonly kind: 'froze';
      readonly characterId: string;
      readonly team: TeamName;
      readonly byTeam: TeamName;
    }
  | { readonly kind: 'friendlyPaint'; readonly shooterTeam: TeamName }
  | { readonly kind: 'respawned'; readonly characterId: string; readonly team: TeamName };

/** What the player does this frame. */
export interface PlayerInput extends MoveInput {
  readonly pitch: number;
  readonly shoot: boolean;
}

/** How far in front of the eyes a paintball starts, so it leaves from the gun. */
const muzzleSteps = 0.4;

function newFighter(info: Character): Fighter {
  return {
    info,
    mover: startState(info.start),
    yaw: info.startYaw,
    pitch: 0,
    status: healedStatus(),
    load: info.load,
    trigger: restingTrigger,
  };
}

export function newGame(): GameState {
  return {
    time: 0,
    fighters: makeTeams().map(newFighter),
    paintballs: [],
    score: startingScore,
    captures: { red: 0, blue: 0 },
  };
}

/** Where a character's eyes are. Paintballs start here, and the player's camera sits here. */
export function eyes(f: Fighter): Point3 {
  const p = f.mover.position;
  return { x: p.x, y: f.mover.feetY + body.eyeHeightSteps, z: p.z };
}

/** A character's body, for paintballs to hit. */
function targetOf(f: Fighter): Target {
  const p = f.mover.position;
  return {
    id: f.info.id,
    body: {
      centreX: p.x,
      centreZ: p.z,
      radius: body.radiusSteps,
      bottom: f.mover.feetY,
      top: f.mover.feetY + body.heightSteps,
    },
  };
}

/** Turns a point on the field into the character's own space (see Splash). */
function splashOn(f: Fighter, at: Point3, team: TeamName): Splash {
  const dx = at.x - f.mover.position.x;
  const dz = at.z - f.mover.position.z;
  const cos = Math.cos(-f.yaw);
  const sin = Math.sin(-f.yaw);
  return { team, x: dx * cos + dz * sin, y: at.y - f.mover.feetY, z: -dx * sin + dz * cos };
}

/** The player moves, aims and shoots. Frozen players cannot do any of these. */
function updatePlayer(
  f: Fighter,
  input: PlayerInput,
  time: number,
  seconds: number,
  random: () => number,
  events: GameEvent[],
  newBalls: Paintball[],
): Fighter {
  if (f.status.frozen) return f;
  const mover = step(f.mover, input, f.info.speed, seconds);
  const aimed = { ...f, mover, yaw: input.yaw, pitch: input.pitch };
  const gun = guns[f.info.gun];
  const pulled = pullTrigger(f.trigger, time, input.shoot, gun, f.load.paintballs, true);
  let load = f.load;
  if (pulled.clicks) events.push({ kind: 'click', characterId: f.info.id });
  if (pulled.fires) {
    const eye = eyes(aimed);
    const ball = launch(
      f.info.team,
      f.info.id,
      eye,
      input.yaw,
      input.pitch,
      gun.spreadDegrees,
      random,
    );
    const speed = Math.hypot(ball.velocity.x, ball.velocity.y, ball.velocity.z);
    const ahead = muzzleSteps / speed;
    const start = {
      x: eye.x + ball.velocity.x * ahead,
      y: eye.y + ball.velocity.y * ahead,
      z: eye.z + ball.velocity.z * ahead,
    };
    newBalls.push({ ...ball, position: start });
    load = { ...load, paintballs: load.paintballs - 1 };
    events.push({ kind: 'shot', characterId: f.info.id, at: start });
  }
  return { ...aimed, load, trigger: pulled.state };
}

/** A paintball hits a character: health, paint, freezing and friendly paint. */
function applyHit(f: Fighter, ball: Paintball, at: Point3, events: GameEvent[]): Fighter {
  const result: HitResult = hitByPaintball(f.status, f.info.team, splashOn(f, at, ball.team));
  if (result.kind === 'froze') {
    events.push({ kind: 'froze', characterId: f.info.id, team: f.info.team, byTeam: ball.team });
  }
  if (result.kind === 'friendlyPaint') {
    events.push({ kind: 'friendlyPaint', shooterTeam: ball.team });
  }
  return { ...f, status: result.status };
}

/** Moves points for the things that happened (SPEC 8). */
function scored(score: Score, events: readonly GameEvent[]): Score {
  let s = score;
  for (const e of events) {
    if (e.kind === 'froze') s = losePointsFor(s, e.team, 'freeze').score;
    if (e.kind === 'friendlyPaint') s = losePointsFor(s, e.shooterTeam, 'friendlyPaint').score;
    if (e.kind === 'respawned') s = losePointsFor(s, e.team, 'respawn').score;
  }
  return s;
}

/** Moves the game on by a short time. AI players stand still until phase 9. */
export function update(
  state: GameState,
  input: PlayerInput,
  seconds: number,
  random: () => number = Math.random,
): { state: GameState; events: GameEvent[] } {
  const time = state.time + seconds;
  const events: GameEvent[] = [];
  const newBalls: Paintball[] = [];
  let fighters = state.fighters.map((f) =>
    f.info.isPlayer ? updatePlayer(f, input, time, seconds, random, events, newBalls) : f,
  );

  const { flying, landed } = fly(
    [...state.paintballs, ...newBalls],
    seconds,
    fighters.map(targetOf),
  );
  for (const { ball, at, characterId } of landed) {
    events.push({ kind: 'splat', at, team: ball.team, characterId });
    if (characterId) {
      fighters = fighters.map((f) =>
        f.info.id === characterId ? applyHit(f, ball, at, events) : f,
      );
    }
  }
  return {
    state: { ...state, time, fighters, paintballs: flying, score: scored(state.score, events) },
    events,
  };
}

/**
 * A character respawns at their team's spawn point, with full health, a full load and no
 * paint (SPEC 6). The far spawn point rule (SPEC 9.2) comes in phase 7.
 */
export function respawn(
  state: GameState,
  characterId: string,
): { state: GameState; events: GameEvent[] } {
  const fighters = state.fighters.map((f) => {
    if (f.info.id !== characterId) return f;
    const spawn = bases[f.info.team].normalSpawn;
    return {
      ...f,
      mover: startState(spawn),
      yaw: f.info.startYaw,
      pitch: 0,
      status: healedStatus(),
      load: fullLoad(),
      trigger: restingTrigger,
    };
  });
  const team = fighter(state, characterId).info.team;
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
