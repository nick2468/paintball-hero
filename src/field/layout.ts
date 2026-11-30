// Where everything stands on the field (SPEC 4). This file holds data only, with no 3D
// drawing, so that tests can check it.
//
// Positions use field steps: x runs west to east (0 to 120), z runs north to south (0 to 70).
// Obstacle positions come from docs/mockups/field.svg.

import { type Point, type Rect, rectAround } from '../geometry';
import { base, field, flag, obstacleSizes, river, tower } from '../settings';

export type TeamName = 'red' | 'blue';

/** The x step where each area starts and ends, west to east (SPEC 4.1). */
export const areaBorders = (() => {
  const lengths = field.areaLengthsSteps;
  const farRedEnd = lengths.farRed;
  const redFlagEnd = farRedEnd + lengths.redFlag;
  const noMansLandEnd = redFlagEnd + lengths.noMansLand;
  const blueFlagEnd = noMansLandEnd + lengths.blueFlag;
  return { farRedEnd, redFlagEnd, noMansLandEnd, blueFlagEnd, farBlueEnd: field.lengthSteps };
})();

/** The middle of the field, north to south. Flags and spawn points sit on this line. */
const middleZ = field.widthSteps / 2;

// --- River (SPEC 4.2) ---

/**
 * The river's centre line is 2 gentle curves (quadratic Bézier curves), traced from
 * docs/mockups/field.svg. Each curve has a start, a control point and an end.
 */
const riverCurves: readonly (readonly [Point, Point, Point])[] = [
  [
    { x: 59.3, z: 0 },
    { x: 57.9, z: 16.6 },
    { x: 60.2, z: 33.2 },
  ],
  [
    { x: 60.2, z: 33.2 },
    { x: 62.4, z: 51.6 },
    { x: 59.6, z: field.widthSteps },
  ],
];

/** Points along the river's centre line, north to south. */
export function riverCentreLine(pointsPerCurve: number): Point[] {
  const points: Point[] = [];
  riverCurves.forEach(([start, control, end], curveIndex) => {
    const first = curveIndex === 0 ? 0 : 1; // Do not repeat the point where curves meet.
    for (let i = first; i <= pointsPerCurve; i++) {
      const t = i / pointsPerCurve;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      points.push({
        x: a * start.x + b * control.x + c * end.x,
        z: a * start.z + b * control.z + c * end.z,
      });
    }
  });
  return points;
}

/** The river's centre line, worked out once, for riverCentreX. */
const riverLookUpLine = riverCentreLine(40);

/** The river's centre x at a north-south position, read from the centre line. */
export function riverCentreX(z: number): number {
  const line = riverLookUpLine;
  for (let i = 1; i < line.length; i++) {
    const before = line[i - 1];
    const after = line[i];
    if (before && after && z <= after.z) {
      const t = (z - before.z) / (after.z - before.z);
      return before.x + t * (after.x - before.x);
    }
  }
  return line[line.length - 1]?.x ?? field.lengthSteps / 2;
}

/** The bridge deck, centred on the river (SPEC 4.2). */
export const bridge: Rect = rectAround(
  { x: riverCentreX(river.bridgeCentreNorthSouthStep), z: river.bridgeCentreNorthSouthStep },
  river.bridgeLengthSteps,
  river.bridgeWidthSteps,
);

// --- Bases (SPEC 4.3 and 4.4) ---

export interface Base {
  readonly team: TeamName;
  readonly flagPole: Point;
  readonly ammoBox: Point;
  readonly normalSpawn: Point;
  readonly farSpawn: Point;
}

/** +1 points east (towards blue), -1 points west (towards red). */
function towardsNoMansLand(team: TeamName): number {
  return team === 'red' ? 1 : -1;
}

function makeBase(team: TeamName, flagPole: Point, farSpawnX: number): Base {
  const ahead = towardsNoMansLand(team);
  return {
    team,
    flagPole,
    ammoBox: { x: flagPole.x + ahead * base.ammoBoxFromPoleSteps, z: flagPole.z },
    normalSpawn: { x: flagPole.x - ahead * base.normalSpawnBehindPoleSteps, z: flagPole.z },
    farSpawn: { x: farSpawnX, z: middleZ },
  };
}

export const bases: Readonly<Record<TeamName, Base>> = {
  red: makeBase('red', base.redFlagPole, areaBorders.farRedEnd / 2),
  blue: makeBase('blue', base.blueFlagPole, (areaBorders.blueFlagEnd + field.lengthSteps) / 2),
};

export const flagCircleRadius = flag.circleRadiusSteps;

// --- Towers (SPEC 4.5) ---

export interface Tower {
  readonly name: string;
  readonly centre: Point;
  /** The side of the tower that has the ladder. */
  readonly ladderSide: 'north' | 'south' | 'east' | 'west';
}

const halfTower = tower.sizeSteps / 2;
const towerGap = 0.5; // Space between a bridge tower and the bridge.

export const towers: readonly Tower[] = [
  {
    name: 'Red bridge tower',
    centre: { x: bridge.minX - halfTower, z: bridge.minZ - towerGap - halfTower },
    ladderSide: 'west',
  },
  {
    name: 'Blue bridge tower',
    centre: { x: bridge.maxX + halfTower, z: bridge.maxZ + towerGap + halfTower },
    ladderSide: 'east',
  },
  {
    name: 'Red base tower',
    centre: { x: areaBorders.farRedEnd, z: middleZ - 10 },
    ladderSide: 'east',
  },
  {
    name: 'Blue base tower',
    centre: { x: areaBorders.blueFlagEnd, z: middleZ + 10 },
    ladderSide: 'west',
  },
];

/** The ground area a tower covers. */
export function towerFootprint(t: Tower): Rect {
  return rectAround(t.centre, tower.sizeSteps, tower.sizeSteps);
}

// --- Obstacles (SPEC 4.6) ---

export type ObstacleKind = 'wall' | 'log' | 'crate' | 'barrels' | 'rock' | 'bush';

export interface Obstacle {
  readonly kind: ObstacleKind;
  readonly centre: Point;
}

/** Obstacle centres, traced from docs/mockups/field.svg. */
export const obstacles: readonly Obstacle[] = [
  // Far red
  { kind: 'wall', centre: { x: 3.8, z: 14.0 } },
  { kind: 'crate', centre: { x: 6.6, z: 51.4 } },
  { kind: 'barrels', centre: { x: 7.1, z: 63.9 } },
  { kind: 'bush', centre: { x: 9.6, z: 17.9 } },
  // Red flag
  { kind: 'log', centre: { x: 31.5, z: 15.8 } },
  { kind: 'rock', centre: { x: 18.2, z: 46.6 } },
  { kind: 'crate', centre: { x: 30.6, z: 57.7 } },
  { kind: 'wall', centre: { x: 19.6, z: 61.2 } },
  { kind: 'bush', centre: { x: 18.9, z: 12.7 } },
  // No Man's Land, red side
  { kind: 'wall', centre: { x: 41.0, z: 25.8 } },
  { kind: 'rock', centre: { x: 47.8, z: 11.2 } },
  { kind: 'log', centre: { x: 41.7, z: 46.4 } },
  { kind: 'crate', centre: { x: 51.6, z: 48.1 } },
  { kind: 'barrels', centre: { x: 42.8, z: 61.7 } },
  { kind: 'bush', centre: { x: 53.1, z: 63.6 } },
  { kind: 'bush', centre: { x: 41.4, z: 4.0 } },
  // No Man's Land, blue side
  { kind: 'crate', centre: { x: 69.6, z: 20.5 } },
  { kind: 'barrels', centre: { x: 78.4, z: 12.3 } },
  { kind: 'log', centre: { x: 77.3, z: 30.2 } },
  { kind: 'wall', centre: { x: 74.3, z: 55.3 } },
  { kind: 'rock', centre: { x: 81.2, z: 42.6 } },
  { kind: 'bush', centre: { x: 69.6, z: 65.0 } },
  { kind: 'bush', centre: { x: 79.3, z: 4.2 } },
  // Blue flag
  { kind: 'crate', centre: { x: 89.1, z: 12.0 } },
  { kind: 'log', centre: { x: 89.0, z: 50.8 } },
  { kind: 'rock', centre: { x: 102.6, z: 24.5 } },
  { kind: 'wall', centre: { x: 101.7, z: 62.6 } },
  { kind: 'bush', centre: { x: 102.6, z: 12.3 } },
  { kind: 'bush', centre: { x: 98.8, z: 49.2 } },
  // Far blue
  { kind: 'crate', centre: { x: 112.7, z: 9.8 } },
  { kind: 'wall', centre: { x: 116.0, z: 51.6 } },
  { kind: 'barrels', centre: { x: 111.4, z: 64.3 } },
  { kind: 'bush', centre: { x: 112.3, z: 21.6 } },
];

/** Gap between the 2 barrels in a pair. */
export const barrelGapSteps = 0.15;

/**
 * The ground area an obstacle covers. Walls and logs lie north to south (SPEC 4.6).
 * A pair of barrels stands side by side, west to east.
 */
export function obstacleFootprint(o: Obstacle): Rect {
  const s = obstacleSizes;
  switch (o.kind) {
    case 'wall':
      return rectAround(o.centre, s.wall.thicknessSteps, s.wall.lengthSteps);
    case 'log':
      return rectAround(o.centre, s.log.acrossSteps, s.log.lengthSteps);
    case 'crate':
      return rectAround(o.centre, s.crate.sizeSteps, s.crate.sizeSteps);
    case 'barrels':
      return rectAround(o.centre, s.barrel.acrossSteps * 2 + barrelGapSteps, s.barrel.acrossSteps);
    case 'rock':
      return rectAround(o.centre, s.rock.acrossSteps, s.rock.acrossSteps);
    case 'bush':
      return rectAround(o.centre, s.bush.acrossSteps, s.bush.acrossSteps);
  }
}
