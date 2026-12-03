import { describe, expect, it } from 'vitest';
import { canStand, inRiver, supportHeight } from '../../src/collision';
import { bridge, ladderFoot, obstacles, riverCentreX, towers } from '../../src/field/layout';
import { facing, type MoveInput, type MoverState, startState, step } from '../../src/movement';
import {
  body,
  gravityStepsPerSecondSquared,
  movement,
  obstacleSizes,
  river,
  speeds,
  tower,
} from '../../src/settings';

const east = -Math.PI / 2;
const west = Math.PI / 2;
const north = 0;
const still: MoveInput = {
  forward: false,
  back: false,
  left: false,
  right: false,
  jump: false,
  yaw: east,
};
const frame = 1 / 60;

/** Runs the movement for a number of seconds with the same input. */
function run(state: MoverState, input: Partial<MoveInput>, seconds: number): MoverState {
  let s = state;
  for (let t = 0; t < seconds; t += frame)
    s = step(s, { ...still, ...input }, speeds.soldier, frame);
  return s;
}

function find(kind: string, x: number) {
  const o = obstacles.find((item) => item.kind === kind && Math.abs(item.centre.x - x) < 0.5);
  if (!o) throw new Error(`No ${kind} near x ${x}`);
  return o;
}

describe('facing', () => {
  it('faces east at yaw -π/2 and north at yaw 0', () => {
    expect(facing(east).x).toBeCloseTo(1);
    expect(facing(east).z).toBeCloseTo(0);
    expect(facing(north).z).toBeCloseTo(-1);
  });
});

describe('walking', () => {
  it('walks forward at soldier speed', () => {
    const s = run(startState({ x: 20, z: 30 }), { forward: true }, 1);
    expect(s.position.x).toBeCloseTo(20 + speeds.soldier, 0);
  });

  it('stands still with no keys pressed', () => {
    const s = run(startState({ x: 20, z: 30 }), {}, 1);
    expect(s.position).toEqual({ x: 20, z: 30 });
    expect(s.feetY).toBe(0);
  });

  it('cannot walk into a wall', () => {
    const wall = find('wall', 3.8);
    const s = run(startState({ x: 1, z: wall.centre.z }), { forward: true }, 2);
    const wallWest = wall.centre.x - obstacleSizes.wall.thicknessSteps / 2;
    expect(s.position.x).toBeLessThanOrEqual(wallWest - body.radiusSteps + 0.01);
  });

  it('slides along a wall when walking into it at an angle', () => {
    const wall = find('wall', 3.8);
    const start = { x: wall.centre.x - 0.6, z: wall.centre.z };
    const s = run(startState(start), { forward: true, yaw: east + 0.6 }, 0.5);
    expect(s.position.z).not.toBeCloseTo(start.z, 1);
  });

  it('cannot enter the river', () => {
    const z = 10;
    const s = run(startState({ x: 53, z }), { forward: true }, 3);
    expect(s.position.x).toBeLessThan(
      riverCentreX(z) - river.widthSteps / 2 - body.radiusSteps + 0.01,
    );
    expect(inRiver(s.position)).toBe(false);
  });

  it('crosses the river on the bridge, stepping up onto the deck', () => {
    const start = { x: bridge.minX - 4, z: (bridge.minZ + bridge.maxZ) / 2 };
    const middle = run(startState(start), { forward: true }, 1.3);
    expect(middle.feetY).toBeCloseTo(river.bridgeDeckTopSteps);
    const end = run(middle, { forward: true }, 2);
    expect(end.position.x).toBeGreaterThan(bridge.maxX);
    expect(end.feetY).toBe(0);
  });

  it('cannot leave the field through the fence', () => {
    const s = run(startState({ x: 20, z: 2 }), { forward: true, yaw: north }, 2);
    expect(s.position.z).toBeCloseTo(body.radiusSteps, 1);
    expect(s.position.z).toBeGreaterThanOrEqual(body.radiusSteps);
  });

  it('walks into a bush, because bushes are for hiding', () => {
    const bush = find('bush', 9.6);
    expect(canStand(bush.centre, 0)).toBe(true);
  });
});

describe('jumping', () => {
  it('jumps to the jump height and lands again', () => {
    let s = startState({ x: 20, z: 30 });
    let highest = 0;
    for (let t = 0; t < 2; t += frame) {
      s = step(s, { ...still, jump: t === 0 }, speeds.soldier, frame);
      highest = Math.max(highest, s.feetY);
    }
    expect(highest).toBeCloseTo(movement.jumpHeightSteps, 1);
    expect(s.feetY).toBe(0);
  });

  it('floats: at half gravity a jump stays in the air about 1.5 seconds (SPEC 18.6)', () => {
    expect(gravityStepsPerSecondSquared).toBe(9.8 / 2);
    let s = startState({ x: 20, z: 30 });
    let airSeconds = 0;
    for (let t = 0; t < 2; t += frame) {
      s = step(s, { ...still, jump: t === 0 }, speeds.soldier, frame);
      if (s.feetY > 0) airSeconds += frame;
    }
    // Up and down again: 2 x the square root of (2 x height / gravity).
    const expected = 2 * Math.sqrt((2 * movement.jumpHeightSteps) / gravityStepsPerSecondSquared);
    expect(airSeconds).toBeCloseTo(expected, 1);
    expect(airSeconds).toBeGreaterThan(1.4);
  });

  it('can jump over a crate', () => {
    const crate = find('crate', 6.6);
    const start = { x: crate.centre.x - 2.1, z: crate.centre.z };
    const blocked = run(startState(start), { forward: true }, 1.5);
    expect(blocked.position.x).toBeLessThan(crate.centre.x);
    const jumped = run(startState(start), { forward: true, jump: true }, 1.5);
    expect(jumped.position.x).toBeGreaterThan(crate.centre.x + 1);
  });

  it('cannot jump over a bush, because it is taller than a jump', () => {
    expect(obstacleSizes.bush.heightSteps).toBeGreaterThan(movement.jumpHeightSteps);
  });

  it('can stand on top of a crate', () => {
    const crate = find('crate', 6.6);
    expect(supportHeight(crate.centre, obstacleSizes.crate.sizeSteps)).toBe(
      obstacleSizes.crate.sizeSteps,
    );
  });
});

describe('ladders', () => {
  const baseTower = towers.find((t) => t.name === 'Red base tower');
  if (!baseTower) throw new Error('No red base tower');
  const foot = ladderFoot(baseTower);

  it('climbs up a ladder in the climb time, and down again', () => {
    // The red base tower's ladder is on its east side, so face west to climb it.
    const start = startState({ x: foot.x + 0.3, z: foot.z });
    const halfway = run(start, { forward: true, yaw: west }, movement.ladderClimbSeconds / 2);
    expect(halfway.climb).not.toBeNull();
    expect(halfway.feetY).toBeGreaterThan(0);
    expect(halfway.feetY).toBeLessThan(tower.platformHeightSteps);

    const up = run(halfway, { yaw: west }, movement.ladderClimbSeconds);
    expect(up.climb).toBeNull();
    expect(up.feetY).toBe(tower.platformHeightSteps);

    // Walk north on the platform: the rail keeps the player on it.
    const walked = run(up, { forward: true, yaw: north }, 2);
    expect(walked.feetY).toBe(tower.platformHeightSteps);
    expect(walked.position.z).toBeGreaterThan(baseTower.centre.z - tower.sizeSteps / 2);

    // From the top of the ladder, face east and climb down.
    const down = run(up, { forward: true, yaw: east }, movement.ladderClimbSeconds + 1);
    expect(down.feetY).toBe(0);
    expect(down.position.x).toBeGreaterThan(baseTower.centre.x + tower.sizeSteps / 2);
  });

  it('does not climb when facing away from the ladder', () => {
    const s = run(startState({ x: foot.x - 0.3, z: foot.z }), { forward: true, yaw: east }, 1);
    expect(s.feetY).toBe(0);
    expect(s.climb).toBeNull();
  });

  it('can walk under a tower, between its legs', () => {
    expect(canStand(baseTower.centre, 0)).toBe(true);
  });
});
