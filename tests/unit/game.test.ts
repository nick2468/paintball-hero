import { describe, expect, it } from 'vitest';
import { standStill } from '../../src/ai/steering';
import {
  type Fighter,
  fighter,
  type GameEvent,
  type GameState,
  newGame,
  paintHit,
  type PlayerInput,
  respawn,
  update as realUpdate,
} from '../../src/game';
import { playerId } from '../../src/characters/roster';
import { bases } from '../../src/field/layout';
import { brush, game, givers, grenade, health, load } from '../../src/settings';
import { hitsToFreeze } from '../../src/combat/health';

const east = -Math.PI / 2;
const idle: PlayerInput = { ...standStill, yaw: east, pitch: 0 };
const noStray = () => 0;

/** These tests check the player's own actions, so the AI players stand still. */
function update(state: GameState, input: PlayerInput, seconds: number, random = noStray) {
  return realUpdate(state, input, seconds, random, { aiPlayers: false });
}
const frame = 1 / 60;

/** Puts a character somewhere, standing on the ground. */
function place(state: GameState, id: string, x: number, z: number): GameState {
  const fighters = state.fighters.map((f) =>
    f.info.id === id ? { ...f, mover: { ...f.mover, position: { x, z }, feetY: 0 } } : f,
  );
  return { ...state, fighters };
}

/** Taps the shoot button once, then waits for the paintball to land. */
function shootOnce(state: GameState) {
  let s = state;
  const events = [];
  for (let i = 0; i < 90; i++) {
    const r = update(s, { ...idle, shoot: i < 3 }, frame, noStray);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

describe('the game', () => {
  it('starts with 20 healthy characters with full loads, and no paintballs', () => {
    const g = newGame();
    expect(g.score).toEqual({ red: 25, blue: 25 });
    expect(g.captures).toEqual({ red: 0, blue: 0 });
    expect(g.fighters).toHaveLength(20);
    expect(g.fighters.every((f) => f.status.health === health.full && !f.status.frozen)).toBe(true);
    expect(g.paintballs).toHaveLength(0);
  });

  it('uses 1 paintball for each shot, and the paintball hits an enemy in front', () => {
    const g = place(newGame(), 'blue-soldier-1', 31, 35);
    const { state, events } = shootOnce(g);
    expect(fighter(state, playerId).load.paintballs).toBe(load.mostPaintballs - 1);
    expect(events.filter((e) => e.kind === 'shot')).toHaveLength(1);
    expect(events.some((e) => e.kind === 'splat' && e.characterId === 'blue-soldier-1')).toBe(true);
    const enemy = fighter(state, 'blue-soldier-1');
    expect(enemy.status.health).toBe(health.full - health.lostPerPaintballHit);
    expect(enemy.status.paint).toHaveLength(1);
    expect(enemy.status.paint[0]?.team).toBe('red');
  });

  it('takes no health from a teammate, but reports friendly paint', () => {
    const g = place(newGame(), 'red-medic-1', 26, 35);
    const { state, events } = shootOnce(g);
    expect(fighter(state, 'red-medic-1').status.health).toBe(health.full);
    expect(events.some((e) => e.kind === 'friendlyPaint' && e.shooterTeam === 'red')).toBe(true);
    // Friendly paint moves 5 points away from the shooter's team.
    expect(state.score).toEqual({ red: 20, blue: 30 });
  });

  it('freezes an enemy after 50 hits, and reports who froze them', () => {
    let g = place(newGame(), 'blue-soldier-1', 31, 35);
    const events = [];
    for (let i = 0; i < hitsToFreeze(); i++) {
      const r = shootOnce(g);
      g = r.state;
      events.push(...r.events);
    }
    expect(fighter(g, 'blue-soldier-1').status.frozen).toBe(true);
    expect(events.filter((e) => e.kind === 'froze')).toEqual([
      { kind: 'froze', characterId: 'blue-soldier-1', team: 'blue', byTeam: 'red' },
    ]);
    // Freezing an enemy moves 10 points to the red team.
    expect(g.score).toEqual({ red: 35, blue: 15 });
  });

  it('clicks and does not fire with 0 paintballs', () => {
    const empty = newGame();
    const fighters = empty.fighters.map((f) =>
      f.info.isPlayer ? { ...f, load: { ...f.load, paintballs: 0 } } : f,
    );
    const { events } = shootOnce({ ...empty, fighters });
    expect(events.filter((e) => e.kind === 'shot')).toHaveLength(0);
    expect(events.filter((e) => e.kind === 'click')).toHaveLength(1);
  });

  it('does not let a frozen player move or shoot', () => {
    const g = newGame();
    const fighters = g.fighters.map((f) =>
      f.info.isPlayer ? { ...f, status: { ...f.status, health: 0, frozen: true } } : f,
    );
    const r = update({ ...g, fighters }, { ...idle, forward: true, shoot: true }, 0.5, noStray);
    expect(fighter(r.state, playerId).mover.position).toEqual(bases.red.normalSpawn);
    expect(r.events).toHaveLength(0);
  });

  it('respawns with full health, a full load and no paint, at the spawn point', () => {
    let g = place(newGame(), playerId, 40, 20);
    const fighters = g.fighters.map((f) =>
      f.info.isPlayer
        ? {
            ...f,
            status: {
              health: 0,
              frozen: true,
              paint: [{ team: 'blue' as const, x: 0, y: 1, z: 0 }],
            },
            load: { paintballs: 3, grenades: 0, brushes: 1 },
          }
        : f,
    );
    g = { ...g, fighters };
    const r = respawn(g, playerId);
    const me = fighter(r.state, playerId);
    expect(me.status).toEqual({ health: health.full, frozen: false, paint: [] });
    expect(me.load).toEqual({
      paintballs: load.mostPaintballs,
      grenades: load.mostGrenades,
      brushes: load.mostBrushes,
    });
    expect(me.mover.position).toEqual(bases.red.normalSpawn);
    expect(r.events).toEqual([{ kind: 'respawned', characterId: playerId, team: 'red' }]);
    // Respawning moves 5 points away from the team.
    expect(r.state.score).toEqual({ red: 20, blue: 30 });
  });
});

describe('the game and the flags', () => {
  it('takes the blue flag after the player stands 10 seconds in the blue flag circle', () => {
    let g = place(newGame(), playerId, bases.blue.flagPole.x, bases.blue.flagPole.z);
    for (let i = 0; i < 10.2 * 60; i++) g = update(g, idle, frame, noStray).state;
    expect(g.flags.blue).toMatchObject({ where: 'carried', carrierId: playerId });
    expect(g.score).toEqual({ red: 40, blue: 10 });
  });

  it('does not let a flag carrier shoot', () => {
    const g = newGame();
    const carrying = {
      ...g,
      flags: {
        ...g.flags,
        blue: { where: 'carried' as const, carrierId: playerId, pointsMoved: 15 },
      },
    };
    const { events } = shootOnce(carrying);
    expect(events.filter((e) => e.kind === 'shot')).toHaveLength(0);
  });

  it('respawns at the far spawn point while an enemy is in the red flag area', () => {
    const g = place(newGame(), 'blue-medic-1', 30, 20);
    expect(fighter(respawn(g, playerId).state, playerId).mover.position).toEqual(
      bases.red.farSpawn,
    );
  });

  it('stops the game when a team wins', () => {
    const won = { ...newGame(), winner: 'red' as const };
    const r = update(won, { ...idle, forward: true }, 1, noStray);
    expect(r.state).toBe(won);
    expect(r.events).toHaveLength(0);
  });

  it('wins on the third capture', () => {
    // The player carries the blue flag, standing in the red flag circle.
    let g: GameState = { ...place(newGame(), playerId, 23, 35), captures: { red: 2, blue: 0 } };
    g = {
      ...g,
      flags: { ...g.flags, blue: { where: 'carried', carrierId: playerId, pointsMoved: 15 } },
    };
    const r = update(g, idle, frame, noStray);
    expect(r.events).toContainEqual({ kind: 'capture', team: 'red' });
    expect(r.state.winner).toBe('red');
    expect(r.state.captures.red).toBe(3);
  });

  it('ends when the time runs out: the team with more points wins', () => {
    const late = {
      ...newGame(),
      time: game.timeLimitSeconds - frame / 2,
      score: { red: 30, blue: 20 },
    };
    const r = update(late, idle, frame, noStray);
    expect(r.state.winner).toBe('red');
    expect(r.events).toContainEqual({ kind: 'won', team: 'red' });
  });

  it('is a tie when the time runs out with the same points', () => {
    const late = { ...newGame(), time: game.timeLimitSeconds - frame / 2 };
    const r = update(late, idle, frame, noStray);
    expect(r.state.winner).toBe('tie');
    expect(r.events).toContainEqual({ kind: 'tie' });
  });

  it('goes on while there is time left', () => {
    const r = update({ ...newGame(), time: game.timeLimitSeconds - 2 }, idle, frame, noStray);
    expect(r.state.winner).toBeNull();
  });
});

/** Runs the game for a while with the same input, and collects the events. */
function play(state: GameState, input: Partial<PlayerInput>, seconds: number) {
  let s = state;
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const r = update(s, { ...idle, ...input }, frame, noStray);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

/** Changes the player. */
function withPlayer(state: GameState, change: (f: Fighter) => Fighter): GameState {
  return { ...state, fighters: state.fighters.map((f) => (f.info.isPlayer ? change(f) : f)) };
}

describe('the game and items', () => {
  it('gives paintballs when the player asks the support gunner they aim at', () => {
    let g = place(newGame(), 'red-supportGunner-1', 20, 35);
    g = withPlayer(g, (f) => ({ ...f, load: { ...f.load, paintballs: 10 } }));
    const r = update(g, { ...idle, ask: true }, frame, noStray);
    expect(fighter(r.state, playerId).load.paintballs).toBe(10 + givers.supportGunnerPaintballs);
    const again = update(r.state, { ...idle, ask: true }, frame, noStray);
    expect(again.events).toContainEqual(
      expect.objectContaining({ kind: 'asked', result: expect.objectContaining({ kind: 'wait' }) }),
    );
  });

  it('gives nothing when the player aims at nobody', () => {
    const r = update(newGame(), { ...idle, ask: true }, frame, noStray);
    expect(r.events.filter((e) => e.kind === 'asked')).toHaveLength(0);
  });

  it('fills paintballs at the red ammo box', () => {
    let g = withPlayer(newGame(), (f) => ({ ...f, load: { ...f.load, paintballs: 4 } }));
    g = place(g, playerId, bases.red.ammoBox.x - 1, bases.red.ammoBox.z);
    expect(fighter(update(g, idle, frame).state, playerId).load.paintballs).toBe(
      load.mostPaintballs,
    );
  });

  it('a brush heals 10% after 5 seconds and cleans the paint', () => {
    let g = newGame();
    const hits = 20;
    for (let i = 0; i < hits; i++) g = paintHit(g, playerId, 'blue').state;
    const started = update(g, { ...idle, useBrush: true }, frame, noStray).state;
    expect(fighter(started, playerId).load.brushes).toBe(2);
    expect(fighter(started, playerId).brushing).not.toBeNull();
    const done = play(started, {}, 5);
    const me = fighter(done.state, playerId);
    expect(me.status.health).toBe(
      health.full - hits * health.lostPerPaintballHit + brush.healPercent,
    );
    expect(me.status.paint).toHaveLength(0);
    expect(done.events).toContainEqual({ kind: 'brushed', characterId: playerId });
  });

  it('cannot shoot or throw while using a brush', () => {
    let g = paintHit(newGame(), playerId, 'blue').state;
    g = update(g, { ...idle, useBrush: true }, frame, noStray).state;
    const r = update(g, { ...idle, shoot: true, throwGrenade: true }, frame, noStray);
    expect(r.events.filter((e) => e.kind === 'shot' || e.kind === 'threw')).toHaveLength(0);
  });

  it('a grenade thrown at enemies takes their health when it lands', () => {
    // Grenades float slowly at James's tiny gravity (about 8 seconds), so wait long enough.
    const grenadeWaitSeconds = 12;
    // A practice throw east, flat, finds where the grenade lands.
    const practice = play(
      update(newGame(), { ...idle, throwGrenade: true }, frame, noStray).state,
      {},
      grenadeWaitSeconds,
    );
    const landing = practice.events.find((e) => e.kind === 'burst');
    if (landing?.kind !== 'burst') throw new Error('The grenade did not burst');
    const at = landing.at;
    // Stand 3 blue players there, near and far, and throw again.
    let g = place(newGame(), 'blue-medic-1', at.x + 1, at.z);
    g = place(g, 'blue-squadLeader-1', at.x + 4, at.z);
    g = place(g, 'blue-supportGunner-1', at.x + 8, at.z);
    const thrown = update(g, { ...idle, throwGrenade: true }, frame, noStray);
    expect(fighter(thrown.state, playerId).load.grenades).toBe(2);
    const done = play(thrown.state, {}, grenadeWaitSeconds);
    expect(done.events.some((e) => e.kind === 'burst')).toBe(true);
    expect(fighter(done.state, 'blue-medic-1').status.health).toBe(health.full - grenade.nearLoss);
    expect(fighter(done.state, 'blue-squadLeader-1').status.health).toBe(
      health.full - grenade.farLoss,
    );
    expect(fighter(done.state, 'blue-supportGunner-1').status.health).toBe(100);
  });

  it('a medic heals a frozen teammate within 2 steps after 3 seconds', () => {
    let g = newGame();
    for (let i = 0; i < hitsToFreeze(); i++) g = paintHit(g, playerId, 'blue').state;
    g = place(g, 'red-medic-1', bases.red.normalSpawn.x + 1.5, bases.red.normalSpawn.z);
    const r = play(g, {}, 3.1);
    const me = fighter(r.state, playerId);
    expect(me.status).toEqual({ health: 100, frozen: false, paint: [] });
    expect(me.load).toEqual(fighter(g, playerId).load);
    expect(r.events).toContainEqual({ kind: 'healed', characterId: playerId });
  });
});
