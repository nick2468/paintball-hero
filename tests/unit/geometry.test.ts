import { describe, expect, it } from 'vitest';
import {
  clamp,
  distance,
  radians,
  rectAround,
  rectOverlapsCircle,
  rectsOverlap,
} from '../../src/geometry';

describe('geometry', () => {
  const box = rectAround({ x: 10, z: 10 }, 4, 2);

  it('makes a box around a centre', () => {
    expect(box).toEqual({ minX: 8, maxX: 12, minZ: 9, maxZ: 11 });
  });

  it('finds boxes that overlap', () => {
    expect(rectsOverlap(box, rectAround({ x: 12, z: 10 }, 2, 2))).toBe(true);
  });

  it('does not count boxes that only touch', () => {
    expect(rectsOverlap(box, rectAround({ x: 13, z: 10 }, 2, 2))).toBe(false);
  });

  it('finds a circle that overlaps a box', () => {
    expect(rectOverlapsCircle(box, { centre: { x: 13, z: 10 }, radius: 1.5 })).toBe(true);
  });

  it('finds a circle that misses a box', () => {
    expect(rectOverlapsCircle(box, { centre: { x: 14, z: 13 }, radius: 1 })).toBe(false);
  });

  it('measures distance', () => {
    expect(distance({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(5);
  });

  it('clamps a number', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });

  it('turns degrees into radians', () => {
    expect(radians(180)).toBeCloseTo(Math.PI);
    expect(radians(90)).toBeCloseTo(Math.PI / 2);
  });
});
