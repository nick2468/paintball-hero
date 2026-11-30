import { describe, expect, it } from 'vitest';
import { type Rect, rectOverlapsCircle, rectsOverlap, rectAround } from '../../src/geometry';
import {
  areaBorders,
  bases,
  bridge,
  flagCircleRadius,
  obstacleFootprint,
  obstacles,
  riverCentreX,
  towerFootprint,
  towers,
} from '../../src/field/layout';
import { base, field, river } from '../../src/settings';

const allBases = Object.values(bases);

/** Things that must stay clear of obstacles and towers. */
function keepClearCircles() {
  return allBases.flatMap((b) => [
    { name: `${b.team} flag circle`, circle: { centre: b.flagPole, radius: flagCircleRadius } },
    {
      name: `${b.team} normal spawn point`,
      circle: { centre: b.normalSpawn, radius: base.spawnMarkRadiusSteps },
    },
    {
      name: `${b.team} far spawn point`,
      circle: { centre: b.farSpawn, radius: base.spawnMarkRadiusSteps },
    },
  ]);
}

/** True if the box touches the river anywhere along its north-south length. */
function overlapsRiver(rect: Rect): boolean {
  const halfWidth = river.widthSteps / 2;
  for (let z = rect.minZ; z <= rect.maxZ; z += 0.25) {
    const centre = riverCentreX(z);
    if (rect.minX < centre + halfWidth && rect.maxX > centre - halfWidth) return true;
  }
  return false;
}

const fieldRect = rectAround(
  { x: field.lengthSteps / 2, z: field.widthSteps / 2 },
  field.lengthSteps,
  field.widthSteps,
);

function inside(rect: Rect, outer: Rect): boolean {
  return (
    rect.minX >= outer.minX &&
    rect.maxX <= outer.maxX &&
    rect.minZ >= outer.minZ &&
    rect.maxZ <= outer.maxZ
  );
}

const placed = [
  ...obstacles.map((o) => ({
    name: `${o.kind} at ${o.centre.x},${o.centre.z}`,
    rect: obstacleFootprint(o),
  })),
  ...towers.map((t) => ({ name: t.name, rect: towerFootprint(t) })),
];

describe('field layout', () => {
  it('puts the areas in the right places', () => {
    expect(areaBorders).toEqual({
      farRedEnd: 13,
      redFlagEnd: 35,
      noMansLandEnd: 85,
      blueFlagEnd: 107,
      farBlueEnd: 120,
    });
  });

  it('runs the river near step 60', () => {
    for (let z = 0; z <= field.widthSteps; z += 5) {
      expect(Math.abs(riverCentreX(z) - 60)).toBeLessThan(3);
    }
  });

  it('puts the bridge across the river at north-south step 35', () => {
    const centre = riverCentreX(35);
    expect(bridge.minX).toBeLessThan(centre - river.widthSteps / 2);
    expect(bridge.maxX).toBeGreaterThan(centre + river.widthSteps / 2);
    expect((bridge.minZ + bridge.maxZ) / 2).toBe(35);
  });

  it('places the ammo boxes and spawn points as in the spec', () => {
    expect(bases.red.ammoBox).toEqual({ x: 29, z: 35 });
    expect(bases.blue.ammoBox).toEqual({ x: 91, z: 35 });
    expect(bases.red.normalSpawn).toEqual({ x: 18, z: 35 });
    expect(bases.blue.normalSpawn).toEqual({ x: 102, z: 35 });
    expect(bases.red.farSpawn.x).toBe(6.5);
    expect(bases.blue.farSpawn.x).toBe(113.5);
  });

  it('has obstacles in all 5 areas', () => {
    const borders = [0, 13, 35, 85, 107, 120];
    for (let i = 0; i < 5; i++) {
      const from = borders[i] ?? 0;
      const to = borders[i + 1] ?? 0;
      const inArea = obstacles.filter((o) => o.centre.x >= from && o.centre.x < to);
      expect(inArea.length, `area ${i + 1}`).toBeGreaterThan(0);
    }
  });

  it.each(placed)('keeps $name inside the field', ({ rect }) => {
    expect(inside(rect, fieldRect)).toBe(true);
  });

  it.each(placed)('keeps $name out of the flag circles and spawn points', ({ rect }) => {
    for (const { name, circle } of keepClearCircles()) {
      expect(rectOverlapsCircle(rect, circle), name).toBe(false);
    }
  });

  it.each(placed)('keeps $name off the bridge and out of the river', ({ rect }) => {
    expect(rectsOverlap(rect, bridge)).toBe(false);
    expect(overlapsRiver(rect)).toBe(false);
  });

  it('does not let obstacles and towers overlap each other', () => {
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        if (a && b) expect(rectsOverlap(a.rect, b.rect), `${a.name} and ${b.name}`).toBe(false);
      }
    }
  });
});
