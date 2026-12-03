import { describe, expect, it } from 'vitest';
import { standStill } from '../../src/ai/steering';
import { playerId } from '../../src/characters/roster';
import { canStand, pushApart } from '../../src/collision';
import { obstacles } from '../../src/field/layout';
import { fighter, newGame, type PlayerInput, update } from '../../src/game';
import { distance } from '../../src/geometry';
import { body } from '../../src/settings';

const gap = body.radiusSteps * 2;
const standing = (x: number, z: number, fixed = false) => ({
  position: { x, z },
  feetY: 0,
  fixed,
});

describe('characters bump into each other (James, play test)', () => {
  it('pushes 2 overlapping characters apart, half each', () => {
    const [a, b] = pushApart([standing(30, 20), standing(30.2, 20)]);
    expect(a && b && distance(a, b)).toBeCloseTo(gap);
    expect(a?.x).toBeCloseTo(30.1 - gap / 2);
    expect(b?.x).toBeCloseTo(30.1 + gap / 2);
  });
  it('leaves characters alone who do not touch', () => {
    const bodies = [standing(30, 20), standing(31, 20)];
    expect(pushApart(bodies)).toEqual(bodies.map((b) => b.position));
  });
  it('pushes apart 2 characters on the very same spot', () => {
    const [a, b] = pushApart([standing(30, 20), standing(30, 20)]);
    expect(a && b && distance(a, b)).toBeCloseTo(gap);
  });
  it('does not move a frozen character: the other one is pushed the whole way', () => {
    const [frozen, walker] = pushApart([standing(30, 20, true), standing(30.2, 20)]);
    expect(frozen).toEqual({ x: 30, z: 20 });
    expect(walker?.x).toBeCloseTo(30 + gap);
  });
  it('does not bump a character standing high above another', () => {
    const high = { position: { x: 30, z: 20 }, feetY: 3, fixed: false };
    expect(pushApart([high, standing(30.1, 20)])).toEqual([
      { x: 30, z: 20 },
      { x: 30.1, z: 20 },
    ]);
  });
  it('never pushes a character into a wall', () => {
    const wall = obstacles.find((o) => o.kind === 'wall');
    if (!wall) throw new Error('No wall');
    // Find a spot just west of the wall where a character can stand.
    let x = wall.centre.x - 0.5;
    while (!canStand({ x, z: wall.centre.z }, 0)) x -= 0.05;
    const [nearWall] = pushApart([standing(x, wall.centre.z), standing(x - 0.1, wall.centre.z)]);
    expect(nearWall && canStand(nearWall, 0)).toBe(true);
  });
  it('stops the player walking through a teammate in the game', () => {
    const idle: PlayerInput = { ...standStill, yaw: -Math.PI / 2, pitch: 0 }; // East.
    let g = newGame();
    const me = fighter(g, playerId).mover.position;
    // A frozen teammate stands 2 steps east of the player.
    g = {
      ...g,
      fighters: g.fighters.map((f) =>
        f.info.id === 'red-medic-1'
          ? {
              ...f,
              mover: { ...f.mover, position: { x: me.x + 2, z: me.z } },
              status: { ...f.status, frozen: true, health: 0 },
            }
          : f,
      ),
    };
    for (let i = 0; i < 60; i++) {
      g = update(g, { ...idle, forward: true }, 1 / 30, Math.random, { aiPlayers: false }).state;
    }
    const player = fighter(g, playerId).mover.position;
    const medic = fighter(g, 'red-medic-1').mover.position;
    expect(distance(player, medic)).toBeGreaterThanOrEqual(gap - 0.01);
    expect(medic).toEqual({ x: me.x + 2, z: me.z });
  });
});
