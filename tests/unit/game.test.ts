import { describe, expect, it } from 'vitest';
import {
  fighter,
  type GameState,
  newGame,
  type PlayerInput,
  respawn,
  update,
} from '../../src/game';
import { bases } from '../../src/field/layout';
import { health, load } from '../../src/settings';

const east = -Math.PI / 2;
const idle: PlayerInput = {
  forward: false,
  back: false,
  left: false,
  right: false,
  jump: false,
  yaw: east,
  pitch: 0,
  shoot: false,
};
const noStray = () => 0;
const frame = 1 / 60;
const playerId = 'red-thirdSoldier';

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
  it('starts with 12 healthy characters with full loads, and no paintballs', () => {
    const g = newGame();
    expect(g.score).toEqual({ red: 25, blue: 25 });
    expect(g.captures).toEqual({ red: 0, blue: 0 });
    expect(g.fighters).toHaveLength(12);
    expect(g.fighters.every((f) => f.status.health === health.full && !f.status.frozen)).toBe(true);
    expect(g.paintballs).toHaveLength(0);
  });

  it('uses 1 paintball for each shot, and the paintball hits an enemy in front', () => {
    const g = place(newGame(), 'blue-thirdSoldier', 31, 35);
    const { state, events } = shootOnce(g);
    expect(fighter(state, playerId).load.paintballs).toBe(load.mostPaintballs - 1);
    expect(events.filter((e) => e.kind === 'shot')).toHaveLength(1);
    expect(events.some((e) => e.kind === 'splat' && e.characterId === 'blue-thirdSoldier')).toBe(
      true,
    );
    const enemy = fighter(state, 'blue-thirdSoldier');
    expect(enemy.status.health).toBe(health.full - health.lostPerPaintballHit);
    expect(enemy.status.paint).toHaveLength(1);
    expect(enemy.status.paint[0]?.team).toBe('red');
  });

  it('takes no health from a teammate, but reports friendly paint', () => {
    const g = place(newGame(), 'red-medic', 26, 35);
    const { state, events } = shootOnce(g);
    expect(fighter(state, 'red-medic').status.health).toBe(health.full);
    expect(events.some((e) => e.kind === 'friendlyPaint' && e.shooterTeam === 'red')).toBe(true);
    // Friendly paint moves 5 points away from the shooter's team.
    expect(state.score).toEqual({ red: 20, blue: 30 });
  });

  it('freezes an enemy after 10 hits, and reports who froze them', () => {
    let g = place(newGame(), 'blue-thirdSoldier', 31, 35);
    const events = [];
    for (let i = 0; i < 10; i++) {
      const r = shootOnce(g);
      g = r.state;
      events.push(...r.events);
    }
    expect(fighter(g, 'blue-thirdSoldier').status.frozen).toBe(true);
    expect(events.filter((e) => e.kind === 'froze')).toEqual([
      { kind: 'froze', characterId: 'blue-thirdSoldier', team: 'blue', byTeam: 'red' },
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
    const g = place(newGame(), 'blue-medic', 30, 20);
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
});
