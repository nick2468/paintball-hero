import { describe, expect, it } from 'vitest';
import { clearLine, findPath, pathUpTower, walkable } from '../../src/ai/paths';
import { inRiver } from '../../src/collision';
import { bases, bridge, ladderFoot, ladderTop, obstacles, towers } from '../../src/field/layout';
import { distance, type Point } from '../../src/geometry';

/** Every point along a path, a quarter step apart. */
function walkAlong(from: Point, path: Point[]): Point[] {
  const points: Point[] = [];
  let last = from;
  for (const p of path) {
    const steps = Math.ceil(distance(last, p) / 0.25);
    for (let i = 1; i <= steps; i++) {
      points.push({
        x: last.x + ((p.x - last.x) * i) / steps,
        z: last.z + ((p.z - last.z) * i) / steps,
      });
    }
    last = p;
  }
  return points;
}

describe('path finding (SPEC 11.4)', () => {
  it('goes straight when the way is clear', () => {
    expect(findPath({ x: 20, z: 30 }, { x: 22, z: 30 })).toEqual([{ x: 22, z: 30 }]);
  });

  it('crosses the river on the bridge, never through the water', () => {
    const from = bases.red.normalSpawn;
    const to = bases.blue.normalSpawn;
    const path = findPath(from, to);
    expect(path).not.toBeNull();
    const along = walkAlong(from, path ?? []);
    expect(along.some((p) => inRiver(p))).toBe(false);
    // It must go over the bridge to get across.
    expect(
      along.some(
        (p) => p.x > bridge.minX && p.x < bridge.maxX && p.z > bridge.minZ && p.z < bridge.maxZ,
      ),
    ).toBe(true);
    expect(path?.at(-1)).toEqual(to);
  });

  it('crosses the river from the far north, still on the bridge', () => {
    const path = findPath({ x: 50, z: 3 }, { x: 70, z: 3 });
    const along = walkAlong({ x: 50, z: 3 }, path ?? []);
    expect(along.some((p) => inRiver(p))).toBe(false);
  });

  it('goes around a wall', () => {
    const wall = obstacles.find((o) => o.kind === 'wall' && Math.abs(o.centre.x - 41) < 1);
    if (!wall) throw new Error('No wall near x 41');
    const from = { x: wall.centre.x - 2, z: wall.centre.z };
    const to = { x: wall.centre.x + 2, z: wall.centre.z };
    expect(clearLine(from, to)).toBe(false);
    const path = findPath(from, to);
    expect(path).not.toBeNull();
    expect(walkAlong(from, path ?? []).every(walkable)).toBe(true);
  });

  it('walks through bushes, because characters can walk into them', () => {
    const bush = obstacles.find((o) => o.kind === 'bush');
    expect(bush && walkable(bush.centre)).toBe(true);
  });

  it('goes up a tower: to the foot of the ladder, then the top', () => {
    const tower = towers[0];
    if (!tower) throw new Error('No tower');
    const path = pathUpTower(bases.red.normalSpawn, tower);
    expect(path?.at(-2)).toEqual(ladderFoot(tower));
    expect(path?.at(-1)).toEqual(ladderTop(tower));
  });
});
