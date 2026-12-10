import { describe, expect, it } from 'vitest';
import { standStill } from '../../src/ai/steering';
import { legSwing, strideAfter } from '../../src/characters/pose';
import { playerId } from '../../src/characters/roster';
import { eyes, targetOf } from '../../src/fighters';
import { obstacleFootprint, obstacles } from '../../src/field/layout';
import {
  fighter,
  type GameState,
  newGame,
  paintHit,
  type PlayerInput,
  respawn,
  update,
} from '../../src/game';
import { body, movement, pose } from '../../src/settings';

const frame = 1 / 30;
const east = -Math.PI / 2;
const idle: PlayerInput = { ...standStill, yaw: east, pitch: 0 };
const noStray = () => 0;
const step = (g: GameState, input: Partial<PlayerInput> = {}) =>
  update(g, { ...idle, ...input }, frame, noStray, { aiPlayers: false }).state;

describe('crouching (James, play test)', () => {
  it('tapping C crouches, and tapping again stands up', () => {
    let g = step(newGame(), { crouch: true });
    expect(fighter(g, playerId).crouching).toBe(true);
    g = step(g); // Not pressed: stays crouching.
    expect(fighter(g, playerId).crouching).toBe(true);
    g = step(g, { crouch: true });
    expect(fighter(g, playerId).crouching).toBe(false);
  });

  it('makes the player lower: their eyes and the part paint can hit', () => {
    const me = fighter(step(newGame(), { crouch: true }), playerId);
    expect(eyes(me).y).toBeCloseTo(body.crouchEyeHeightSteps);
    expect(targetOf(me).body.top).toBeCloseTo(body.crouchHeightSteps);
    expect(body.crouchHeightSteps).toBeLessThan(1); // Lower than a crate, rock or wall.
  });

  it('walks at half speed while crouching', () => {
    const walk = (crouch: boolean) => {
      let g = crouch ? step(newGame(), { crouch: true }) : newGame();
      const start = fighter(g, playerId).mover.position.x;
      for (let i = 0; i < 30; i++) g = step(g, { forward: true });
      return fighter(g, playerId).mover.position.x - start;
    };
    expect(walk(true)).toBeCloseTo(walk(false) * movement.crouchSpeedFactor, 1);
  });

  it('stands the player up when they respawn', () => {
    let g = step(newGame(), { crouch: true });
    g = respawn(g, playerId).state;
    expect(fighter(g, playerId).crouching).toBe(false);
  });
});

describe('AI players take cover', () => {
  it('an AI player hit next to something low crouches behind it', () => {
    const crate = obstacles.find((o) => o.kind === 'crate');
    if (!crate) throw new Error('No crate');
    const box = obstacleFootprint(crate);
    let g = newGame();
    g = {
      ...g,
      fighters: g.fighters.map((f) =>
        f.info.id === 'blue-rifleman-1'
          ? { ...f, mover: { ...f.mover, position: { x: box.maxX + 0.5, z: crate.centre.z } } }
          : f,
      ),
    };
    g = update(g, idle, frame, noStray).state; // The AI player notes its health.
    g = paintHit(g, 'blue-rifleman-1', 'red').state;
    for (let i = 0; i < 3; i++) g = update(g, idle, frame, noStray).state;
    expect(fighter(g, 'blue-rifleman-1').crouching).toBe(true);
  });
});

describe('running legs', () => {
  it('swings the legs once for every stride', () => {
    expect(strideAfter(0, pose.strideSteps / 2)).toBeCloseTo(0.5);
    expect(strideAfter(0.75, pose.strideSteps / 2)).toBeCloseTo(0.25);
    expect(legSwing(0)).toBeCloseTo(0);
    expect(legSwing(0.25)).toBeCloseTo((pose.legSwingDegrees * Math.PI) / 180);
  });
});
