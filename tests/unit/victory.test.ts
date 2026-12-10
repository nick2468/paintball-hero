import { describe, expect, it } from 'vitest';
import { bases } from '../../src/field/layout';
import { distance } from '../../src/geometry';
import { facing } from '../../src/movement';
import { body, teamMakeup, victory } from '../../src/settings';
import { between, danceCamera, danceSpots, flight } from '../../src/victory';

describe('the victory dance (SPEC 10.5)', () => {
  it('puts the whole red team in a ring around the red flag pole', () => {
    const spots = danceSpots('red', 6);
    expect(spots).toHaveLength(6);
    for (const s of spots) {
      expect(distance(s.at, bases.red.flagPole)).toBeCloseTo(victory.danceCircleSteps);
    }
  });
  it('fits any team of 2 to 10 without overlapping, and clear of the boxes (18.2, 18.14)', () => {
    for (let count = teamMakeup.smallestTeam; count <= teamMakeup.biggestTeam; count++) {
      const spots = danceSpots('red', count);
      expect(spots).toHaveLength(count);
      for (const a of spots) {
        for (const b of spots) {
          if (a !== b) expect(distance(a.at, b.at)).toBeGreaterThan(body.radiusSteps * 4);
        }
        expect(distance(a.at, bases.red.grenadeBox)).toBeGreaterThan(body.radiusSteps + 0.5);
        expect(distance(a.at, bases.red.ammoBox)).toBeGreaterThan(body.radiusSteps + 0.5);
      }
    }
  });
  it('has every dancer face the camera', () => {
    const camera = danceCamera('red').at;
    for (const s of danceSpots('red', 6)) {
      const ahead = facing(s.yaw);
      const toCamera = { x: camera.x - s.at.x, z: camera.z - s.at.z };
      const length = Math.hypot(toCamera.x, toCamera.z);
      expect((ahead.x * toCamera.x + ahead.z * toCamera.z) / length).toBeCloseTo(1);
    }
  });
  it('watches from the No Man’s Land side, looking at the pole', () => {
    const { at, lookAt } = danceCamera('red');
    expect(at.x).toBeGreaterThan(bases.red.flagPole.x);
    expect(lookAt.x).toBe(bases.red.flagPole.x);
  });
  it('flies the camera out gently, and arrives on time', () => {
    expect(flight(0)).toBe(0);
    expect(flight(victory.cameraFlySeconds / 2)).toBeCloseTo(0.5);
    expect(flight(victory.cameraFlySeconds)).toBe(1);
    expect(flight(victory.cameraFlySeconds * 3)).toBe(1);
    const from = { x: 0, y: 0, z: 0 };
    const to = { x: 10, y: 4, z: -2 };
    expect(between(from, to, 0.5)).toEqual({ x: 5, y: 2, z: -1 });
  });
});
