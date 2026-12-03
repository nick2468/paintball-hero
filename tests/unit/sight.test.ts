import { describe, expect, it } from 'vitest';
import { canSee } from '../../src/ai/sight';
import { obstacles } from '../../src/field/layout';
import { body } from '../../src/settings';

const east = -Math.PI / 2;
const looker = { eyes: { x: 20, y: 1.6, z: 30 }, yaw: east };
const at = (x: number, z: number, hidden = false, height: number = body.heightSteps) => ({
  feet: { x, y: 0, z },
  height,
  hidden,
});

describe('AI sight (SPEC 11.3)', () => {
  it('sees an enemy in front, in range', () => {
    expect(canSee(looker, at(30, 30))).toBe(true);
  });
  it('sees 25 steps, and no further (James, SPEC 18.5)', () => {
    expect(canSee(looker, at(44, 30))).toBe(true);
    expect(canSee(looker, at(46, 30))).toBe(false);
  });
  it('sees inside a 120 degree view, and not behind', () => {
    // 50 degrees to the side is inside; 70 degrees is outside.
    const r = 10;
    const side = (degrees: number) => {
      const a = (degrees * Math.PI) / 180;
      return at(20 + r * Math.cos(a), 30 + r * Math.sin(a));
    };
    expect(canSee(looker, side(50))).toBe(true);
    expect(canSee(looker, side(70))).toBe(false);
    expect(canSee(looker, at(10, 30))).toBe(false);
  });
  it('does not see an enemy hidden in a bush', () => {
    expect(canSee(looker, at(30, 30, true))).toBe(false);
  });
  it('does not see an enemy behind a wall', () => {
    const wall = obstacles.find((o) => o.kind === 'wall' && Math.abs(o.centre.x - 41) < 1);
    if (!wall) throw new Error('No wall near x 41');
    const eyes = { eyes: { x: wall.centre.x - 6, y: 1.6, z: wall.centre.z }, yaw: east };
    expect(canSee(eyes, at(wall.centre.x + 1, wall.centre.z))).toBe(false);
    expect(canSee(eyes, at(wall.centre.x - 1, wall.centre.z))).toBe(true);
  });
  it('sees a crouching enemy in the open, but not one crouching behind a crate', () => {
    expect(canSee(looker, at(30, 30, false, body.crouchHeightSteps))).toBe(true);
    const crate = obstacles.find((o) => o.kind === 'crate');
    if (!crate) throw new Error('No crate');
    const eyes = { eyes: { x: crate.centre.x - 6, y: 1.6, z: crate.centre.z }, yaw: east };
    const behind = at(crate.centre.x + 0.9, crate.centre.z, false, body.crouchHeightSteps);
    expect(canSee(eyes, behind)).toBe(false);
  });
  it('sees through a bush, when nobody hides in it', () => {
    const bush = obstacles.find((o) => o.kind === 'bush' && Math.abs(o.centre.x - 41.4) < 1);
    if (!bush) throw new Error('No bush near x 41');
    const eyes = { eyes: { x: bush.centre.x - 5, y: 1.6, z: bush.centre.z }, yaw: east };
    expect(canSee(eyes, at(bush.centre.x + 4, bush.centre.z))).toBe(true);
  });
});
