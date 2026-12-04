import { describe, expect, it } from 'vitest';
import { standStill } from '../../src/ai/steering';
import { bases, towers } from '../../src/field/layout';
import { ai, tower } from '../../src/settings';
import { freshMind, think } from '../../src/ai/brain';
import {
  fighter,
  type GameEvent,
  type GameState,
  newGame,
  paintHit,
  type PlayerInput,
  update,
} from '../../src/game';
import { inRiver } from '../../src/collision';
import { hitsToFreeze } from '../../src/combat/health';
import { playerId } from '../../src/characters/roster';

const frame = 1 / 30;
const west = Math.PI / 2;
const idle: PlayerInput = { ...standStill, yaw: -Math.PI / 2, pitch: 0 };

/** A repeatable "random" number list, so the tests give the same result every time. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Runs the game with the AI on, while the player stands still. */
function play(state: GameState, seconds: number, random = seeded(7)) {
  let s = state;
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const r = update(s, idle, frame, random);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

/** Changes one character. */
function change(
  state: GameState,
  id: string,
  how: (f: GameState['fighters'][number]) => GameState['fighters'][number],
): GameState {
  return { ...state, fighters: state.fighters.map((f) => (f.info.id === id ? how(f) : f)) };
}

function place(state: GameState, id: string, x: number, z: number, yaw?: number): GameState {
  return change(state, id, (f) => ({
    ...f,
    mover: { ...f.mover, position: { x, z }, feetY: 0 },
    yaw: yaw ?? f.yaw,
  }));
}

describe('AI players in the game (SPEC 11)', () => {
  it('a blue player who sees the player shoots at them', () => {
    const g = place(newGame(), 'blue-soldier-1', 30, 35, west);
    const r = play(g, 3);
    expect(r.events.some((e) => e.kind === 'shot' && e.characterId === 'blue-soldier-1')).toBe(
      true,
    );
  });

  it('does not shoot while a teammate is in the way, and shoots when the way is clear', () => {
    // Blue soldier 1 looks west at the player. Blue soldier 2 stands in between.
    const player = fighter(newGame(), playerId).mover.position;
    const shooterAt = { x: player.x + 12, z: player.z };
    let g = place(newGame(), 'blue-soldier-1', shooterAt.x, shooterAt.z, west);
    // No grenades, so it does not throw one at the red team standing together.
    g = change(g, 'blue-soldier-1', (f) => ({ ...f, load: { ...f.load, grenades: 0 } }));
    g = place(g, 'blue-soldier-2', shooterAt.x - 6, shooterAt.z);
    const shoots = (state: GameState) => {
      const world = {
        fighters: state.fighters,
        flags: state.flags,
        order: 'attack' as const,
        time: 0,
        gathering: false,
        pickUpSeconds: {},
      };
      return think(fighter(state, 'blue-soldier-1'), freshMind, world, frame).input.shoot;
    };
    expect(shoots(g)).toBe(false);
    // The teammate steps 4 steps to the side: the way is clear.
    g = place(g, 'blue-soldier-2', shooterAt.x - 6, shooterAt.z + 4);
    expect(shoots(g)).toBe(true);
  });

  it('paints a teammate fewer than 50 times in 2 minutes of AI play (SPEC 18.10)', () => {
    // Before phase 15, the same 2 minutes had about 850 teammate hits.
    for (const seed of [3, 7]) {
      const r = play(newGame(), 120, seeded(seed));
      const teammateHits = r.events.filter((e) => e.kind === 'friendlyPaint').length;
      expect(teammateHits).toBeLessThan(50);
      expect(r.events.some((e) => e.kind === 'froze')).toBe(true);
    }
  }, 120000);

  it('the squad leader orders Defend 5 seconds after the team falls behind', () => {
    const g = { ...newGame(), score: { red: 10, blue: 40 } };
    expect(play(g, 4.9).state.ai.orders.order.red).toBe('attack');
    expect(play(g, 5.1).state.ai.orders.order.red).toBe('defend');
  });

  it('attacking blue soldiers walk west, towards the red flag, and stay out of the river', () => {
    const start = fighter(newGame(), 'blue-soldier-2').mover.position;
    let g = newGame();
    let wet = false;
    for (let i = 0; i < 10; i++) {
      g = play(g, 1).state;
      wet ||= inRiver(fighter(g, 'blue-soldier-2').mover.position);
    }
    expect(fighter(g, 'blue-soldier-2').mover.position.x).toBeLessThan(start.x - 20);
    expect(wet).toBe(false);
  });

  it('a frozen AI player with no medic on the way respawns after 20 seconds', () => {
    let g = newGame();
    for (let i = 0; i < hitsToFreeze(); i++) g = paintHit(g, 'blue-squadLeader-1', 'red').state;
    // Both medics are frozen too, so neither is on the way.
    for (const medic of ['blue-medic-1', 'blue-medic-2']) {
      g = change(g, medic, (f) => ({ ...f, status: { ...f.status, frozen: true, health: 0 } }));
    }
    const leader = fighter(g, 'blue-squadLeader-1');
    const world = {
      fighters: g.fighters,
      flags: g.flags,
      order: 'attack' as const,
      time: 0,
      gathering: false,
      pickUpSeconds: {},
    };
    const waited = (seconds: number) =>
      think(leader, { ...freshMind, frozenSeconds: seconds }, world, frame).respawn;
    expect(waited(ai.frozenWaitSeconds - 1)).toBe(false);
    expect(waited(ai.frozenWaitSeconds)).toBe(true);
  });

  it('a frozen AI medic respawns at once (James, play test)', () => {
    let g = newGame();
    for (let i = 0; i < hitsToFreeze(); i++) g = paintHit(g, 'blue-medic-1', 'red').state;
    expect(fighter(g, 'blue-medic-1').status.frozen).toBe(true);
    const r = play(g, frame);
    expect(r.events).toContainEqual({
      kind: 'respawned',
      characterId: 'blue-medic-1',
      team: 'blue',
    });
    expect(fighter(r.state, 'blue-medic-1').status.frozen).toBe(false);
  });

  it('a medic walks to a frozen teammate and heals them', () => {
    let g = newGame();
    for (let i = 0; i < hitsToFreeze(); i++) g = paintHit(g, 'blue-soldier-2', 'red').state;
    const r = play(g, 12);
    expect(r.events).toContainEqual({ kind: 'healed', characterId: 'blue-soldier-2' });
  });

  it('the medic walks a long way to heal a frozen teammate, who waits for it', () => {
    let g = place(newGame(), 'blue-supportGunner-1', 68, 38); // At the bridge.
    g = place(g, 'blue-medic-1', 110, 60); // About 47 steps away.
    for (let i = 0; i < hitsToFreeze(); i++) g = paintHit(g, 'blue-supportGunner-1', 'red').state;
    g = {
      ...g,
      ai: { ...g.ai, orders: { ...g.ai.orders, order: { red: 'defend', blue: 'defend' } } },
    };
    const r = play(g, 25);
    expect(r.events).toContainEqual({ kind: 'healed', characterId: 'blue-supportGunner-1' });
    const gunnerRespawned = r.events.some(
      (e) => e.kind === 'respawned' && e.characterId === 'blue-supportGunner-1',
    );
    expect(gunnerRespawned).toBe(false);
  });

  it('an AI player who ends up on a tower platform climbs back down', () => {
    const t = towers.find((x) => x.name === 'Blue bridge tower');
    if (!t) throw new Error('No blue bridge tower');
    let g = change(newGame(), 'blue-supportGunner-1', (f) => ({
      ...f,
      mover: { ...f.mover, position: { ...t.centre }, feetY: tower.platformHeightSteps },
    }));
    g = play(g, 8).state;
    const gunner = fighter(g, 'blue-supportGunner-1');
    expect(gunner.mover.feetY).toBeLessThan(0.5);
  });

  it('an AI player carrying the red flag takes it home and captures it', () => {
    let g = place(newGame(), 'blue-soldier-2', 80, 35);
    g = {
      ...g,
      flags: {
        ...g.flags,
        red: { where: 'carried', carrierId: 'blue-soldier-2', pointsMoved: 15 },
      },
    };
    const r = play(g, 15);
    expect(r.events).toContainEqual({ kind: 'capture', team: 'blue' });
    expect(r.state.flags.red).toEqual({ where: 'pole' });
  });

  it('plays for a whole minute with things happening', () => {
    const r = play(newGame(), 60, seeded(3));
    const kinds = new Set(r.events.map((e) => e.kind));
    expect(kinds.has('shot')).toBe(true);
    expect(kinds.has('splat')).toBe(true);
    // Every character is still on the field.
    for (const f of r.state.fighters) {
      expect(inRiver(f.mover.position)).toBe(false);
      expect(f.mover.position.x).toBeGreaterThan(0);
      expect(f.mover.position.x).toBeLessThan(120);
    }
    expect(bases.red.flagPole).toBeDefined();
  });
});
