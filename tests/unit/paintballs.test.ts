import { describe, expect, it } from 'vitest';
import {
  aimDirection,
  fly,
  launch,
  type Paintball,
  type Target,
} from '../../src/combat/paintballs';
import { segmentHitsBox, segmentHitsCylinder } from '../../src/combat/rays';
import { obstacles } from '../../src/field/layout';
import { gravity, paintball } from '../../src/settings';

const east = -Math.PI / 2;
const noStray = () => 0;

function flyUntilLanded(ball: Paintball, targets: Target[] = []) {
  let flying = [ball];
  for (let i = 0; i < 600 && flying.length > 0; i++) {
    const r = fly(flying, 1 / 60, targets);
    if (r.landed[0]) return r.landed[0];
    flying = r.flying;
  }
  return null;
}

describe('rays', () => {
  const box = { min: { x: 1, y: 0, z: -1 }, max: { x: 2, y: 1, z: 1 } };
  it('finds where a segment enters a box', () => {
    expect(segmentHitsBox({ x: 0, y: 0.5, z: 0 }, { x: 4, y: 0.5, z: 0 }, box)).toBeCloseTo(0.25);
  });
  it('misses a box above it', () => {
    expect(segmentHitsBox({ x: 0, y: 2, z: 0 }, { x: 4, y: 2, z: 0 }, box)).toBeNull();
  });
  const body = { centreX: 5, centreZ: 0, radius: 0.5, bottom: 0, top: 2 };
  it('finds where a segment enters a cylinder', () => {
    expect(segmentHitsCylinder({ x: 0, y: 1, z: 0 }, { x: 10, y: 1, z: 0 }, body)).toBeCloseTo(
      0.45,
    );
  });
  it('misses a cylinder to the side', () => {
    expect(segmentHitsCylinder({ x: 0, y: 1, z: 2 }, { x: 10, y: 1, z: 2 }, body)).toBeNull();
  });
  it('finds a paintball falling onto the top of a cylinder', () => {
    expect(segmentHitsCylinder({ x: 5, y: 3, z: 0 }, { x: 5, y: 1, z: 0 }, body)).toBeCloseTo(0.5);
  });
});

describe('paintballs', () => {
  it('aims east at yaw -π/2', () => {
    const d = aimDirection(east, 0);
    expect(d.x).toBeCloseTo(1);
    expect(d.y).toBeCloseTo(0);
  });

  it('flies at paintball speed', () => {
    const ball = launch('red', 'me', { x: 20, y: 1.6, z: 30 }, east, 0, 0, noStray);
    expect(Math.hypot(ball.velocity.x, ball.velocity.y, ball.velocity.z)).toBeCloseTo(
      paintball.speedStepsPerSecond,
    );
  });

  it('strays no more than the spread', () => {
    let calls = 0;
    const most = () => (calls++ % 2 === 0 ? 1 : 0.25);
    const ball = launch('red', 'me', { x: 0, y: 0, z: 0 }, east, 0, 3, most);
    const angle = Math.acos(ball.velocity.x / paintball.speedStepsPerSecond);
    expect((angle * 180) / Math.PI).toBeLessThanOrEqual(3.0001);
  });

  it('drops a tiny bit with gravity and lands on the ground', () => {
    const ball = launch('red', 'me', { x: 5, y: 1.6, z: 30 }, east, 0, 0, noStray);
    const landing = flyUntilLanded(ball);
    expect(landing?.characterId).toBeNull();
    expect(landing?.at.y).toBeCloseTo(0);
    // Falling 1.6 steps takes the square root of (2 x 1.6 / gravity) seconds: about 2.5
    // at James's tiny gravity, so it lands about 100 steps away (SPEC 18.6).
    const fallSeconds = Math.sqrt((2 * 1.6) / gravity.paintballsStepsPerSecondSquared);
    const expected = 5 + paintball.speedStepsPerSecond * fallSeconds;
    expect(landing?.at.x).toBeGreaterThan(expected - 1);
    expect(landing?.at.x).toBeLessThan(expected + 1);
  });

  it('hits an enemy in front, and not the shooter', () => {
    const targets: Target[] = [
      { id: 'me', body: { centreX: 20, centreZ: 30, radius: 0.35, bottom: 0, top: 1.8 } },
      { id: 'enemy', body: { centreX: 26, centreZ: 30, radius: 0.35, bottom: 0, top: 1.8 } },
    ];
    const ball = launch('red', 'me', { x: 20, y: 1.6, z: 30 }, east, 0, 0, noStray);
    const landing = flyUntilLanded(ball, targets);
    expect(landing?.characterId).toBe('enemy');
    expect(landing?.at.x).toBeCloseTo(26 - 0.35, 1);
  });

  it('stops at an obstacle, such as a wall', () => {
    const wall = obstacles.find((o) => o.kind === 'wall');
    if (!wall) throw new Error('No wall');
    const from = { x: wall.centre.x - 5, y: 0.5, z: wall.centre.z };
    const ball = launch('red', 'me', from, east, 0, 0, noStray);
    const landing = flyUntilLanded(ball);
    expect(landing?.characterId).toBeNull();
    expect(landing?.at.x).toBeLessThan(wall.centre.x);
    expect(landing?.at.y).toBeGreaterThan(0.3);
  });

  // James: paint goes through bushes, like leaves.
  const bush = obstacles.find((o) => o.kind === 'bush');
  if (!bush) throw new Error('No bush');
  const inBush = { centreX: bush.centre.x, centreZ: bush.centre.z, radius: 0.35, bottom: 0 };

  it('goes through a bush', () => {
    const from = { x: bush.centre.x - 5, y: 1, z: bush.centre.z };
    const ball = launch('red', 'me', from, east, 0, 0, noStray);
    const landing = flyUntilLanded(ball);
    expect(landing?.at.x ?? Infinity).toBeGreaterThan(bush.centre.x + 1);
  });

  it('lets a character inside a bush shoot out', () => {
    const eye = { x: bush.centre.x, y: 1.6, z: bush.centre.z };
    const ball = launch('red', 'me', eye, east, 0, 0, noStray);
    expect(fly([ball], 1 / 60, []).landed).toEqual([]);
  });

  it('lets an enemy paint a character inside a bush', () => {
    const hider: Target = { id: 'hider', body: { ...inBush, top: 1.8 } };
    const from = { x: bush.centre.x - 6, y: 1.2, z: bush.centre.z };
    const ball = launch('blue', 'enemy', from, east, 0, 0, noStray);
    expect(flyUntilLanded(ball, [hider])?.characterId).toBe('hider');
  });
});
