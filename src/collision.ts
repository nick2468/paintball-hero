// The one collision module (AGENTS.md section 5). It decides where a character can stand
// and how high the ground is under them. It holds no 3D drawing, so tests can check it.
//
// Positions use field steps: x runs west to east, z runs north to south, y is height.
//
// - Blockers are solid things a character cannot walk through: obstacles, tower legs,
//   platform rails and bridge rails. A blocker covers a box on the ground, from a bottom
//   height to a top height.
// - Surfaces are things a character can stand on: the bridge deck and tower platforms.
// - The fence keeps characters inside the field. The river keeps them off the water,
//   except on the bridge. Bushes are not blockers: characters walk into them to hide.
// - Characters are solid too: they cannot walk through each other (James, play test).

import { type Point, type Rect, rectAround, rectOverlapsCircle } from './geometry';
import {
  bases,
  bridge,
  obstacleFootprint,
  obstacles,
  platformRailPieces,
  riverCentreX,
  type Tower,
  towerFootprint,
  towerLegCentres,
  teams,
  towers,
} from './field/layout';
import { body, field, mortar, obstacleSizes, railHeightSteps, river, tower } from './settings';

const bridgeDeckTop = river.bridgeDeckTopSteps;

export interface Blocker {
  readonly name: string;
  readonly rect: Rect;
  readonly bottom: number;
  readonly top: number;
}

export interface Surface {
  readonly name: string;
  readonly rect: Rect;
  readonly top: number;
}

const railThickness = 0.15;

/** The height of each kind of obstacle. Bushes are missing on purpose (see above). */
const obstacleTops = {
  wall: obstacleSizes.wall.heightSteps,
  log: obstacleSizes.log.acrossSteps,
  crate: obstacleSizes.crate.sizeSteps,
  barrels: obstacleSizes.barrel.heightSteps,
  rock: obstacleSizes.rock.heightSteps,
} as const;

function obstacleBlockers(): Blocker[] {
  const list: Blocker[] = [];
  for (const o of obstacles) {
    if (o.kind === 'bush') continue;
    const name = `${o.kind} at ${o.centre.x},${o.centre.z}`;
    list.push({ name, rect: obstacleFootprint(o), bottom: 0, top: obstacleTops[o.kind] });
  }
  return list;
}

/** The legs, and the platform rail with its gap at the ladder. */
function towerBlockers(t: Tower): Blocker[] {
  const leg = tower.legThicknessSteps;
  const legs = towerLegCentres(t).map((centre) => ({
    name: `${t.name} leg`,
    rect: rectAround(centre, leg, leg),
    bottom: 0,
    top: tower.platformHeightSteps + body.heightSteps,
  }));
  const rails = platformRailPieces(t).map((rect) => ({
    name: `${t.name} rail`,
    rect,
    bottom: tower.platformHeightSteps,
    top: tower.platformHeightSteps + railHeightSteps,
  }));
  return [...legs, ...rails];
}

function bridgeRailBlockers(): Blocker[] {
  const length = bridge.maxX - bridge.minX;
  const centreX = (bridge.minX + bridge.maxX) / 2;
  return [bridge.minZ, bridge.maxZ].map((z) => ({
    name: 'bridge rail',
    rect: rectAround({ x: centreX, z }, length, railThickness),
    bottom: 0,
    top: bridgeDeckTop + railHeightSteps,
  }));
}

/** Each team's paint mortar is solid, like an obstacle (SPEC 18.13). */
function mortarBlockers(): Blocker[] {
  return teams.map((team) => ({
    name: `${team} mortar`,
    rect: rectAround(bases[team].mortar, mortar.sizeSteps, mortar.sizeSteps),
    bottom: 0,
    top: mortar.heightSteps,
  }));
}

/** Every blocker on the field. */
export const blockers: readonly Blocker[] = [
  ...obstacleBlockers(),
  ...mortarBlockers(),
  ...towers.flatMap(towerBlockers),
  ...bridgeRailBlockers(),
];

/** Every surface on the field, apart from the grass. */
export const surfaces: readonly Surface[] = [
  { name: 'bridge deck', rect: bridge, top: bridgeDeckTop },
  ...towers.map((t) => ({
    name: `${t.name} platform`,
    rect: towerFootprint(t),
    top: tower.platformHeightSteps,
  })),
];

/** True if a character's body at this spot would be over the water. */
export function inRiver(at: Point): boolean {
  const onBridge =
    at.x >= bridge.minX && at.x <= bridge.maxX && at.z >= bridge.minZ && at.z <= bridge.maxZ;
  if (onBridge) return false;
  return Math.abs(at.x - riverCentreX(at.z)) < river.widthSteps / 2 + body.radiusSteps;
}

/** True if a character's body at this spot stays inside the fence. */
export function insideFence(at: Point): boolean {
  const r = body.radiusSteps;
  return at.x >= r && at.x <= field.lengthSteps - r && at.z >= r && at.z <= field.widthSteps - r;
}

/**
 * True if a character whose feet are at feetY can stand at this spot. Things lower than
 * feetY plus the step-up height do not block, because the character steps onto them.
 */
export function canStand(at: Point, feetY: number): boolean {
  if (!insideFence(at) || inRiver(at)) return false;
  const circle = { centre: at, radius: body.radiusSteps };
  const head = feetY + body.heightSteps;
  return !blockers.some(
    (b) =>
      feetY + body.stepUpSteps < b.top && head > b.bottom && rectOverlapsCircle(b.rect, circle),
  );
}

/**
 * The height of the highest thing a character can stand on at this spot, no higher than
 * their feet plus the step-up height. The grass is at 0.
 */
export function supportHeight(at: Point, feetY: number): number {
  const circle = { centre: at, radius: body.radiusSteps };
  const reach = feetY + body.stepUpSteps;
  let highest = 0;
  for (const s of surfaces) {
    const centreOn =
      at.x >= s.rect.minX && at.x <= s.rect.maxX && at.z >= s.rect.minZ && at.z <= s.rect.maxZ;
    if (centreOn && s.top <= reach) highest = Math.max(highest, s.top);
  }
  for (const b of blockers) {
    if (b.bottom === 0 && b.top <= reach && rectOverlapsCircle(b.rect, circle)) {
      highest = Math.max(highest, b.top);
    }
  }
  return highest;
}

/** A box that stops paintballs. */
export interface PaintStopper {
  readonly rect: Rect;
  readonly bottom: number;
  readonly top: number;
}

/** How thick the bridge deck and the tower platforms are, for stopping paint. */
const floorThickness = 0.25;

/**
 * Everything that stops paintballs, apart from characters and the ground (SPEC 4.6 and
 * 5.3). Paint goes through bushes, like leaves (James), so a hidden character can shoot
 * out of a bush and can be hit inside one. Bushes are not blockers, so they are not here.
 */
export const paintStoppers: readonly PaintStopper[] = [
  ...blockers,
  ...surfaces.map((s) => ({ rect: s.rect, bottom: s.top - floorThickness, top: s.top })),
];

/** A character's body, for bumping into other characters. */
export interface BumpBody {
  readonly position: Point;
  readonly feetY: number;
  /** True if nothing can push this character: a frozen one, or one on a ladder. */
  readonly fixed: boolean;
}

/**
 * Pushes characters apart where their bodies overlap, so nobody walks through anybody
 * (James, play test: everyone blocks). Each pushes the other back by half the overlap; a
 * fixed character pushes the whole way and does not move. Nobody is pushed into a wall.
 * Gives every character's new position, in the same order.
 */
export function pushApart(bodies: readonly BumpBody[]): Point[] {
  const at: Point[] = bodies.map((b) => b.position);
  const gap = body.radiusSteps * 2;
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i];
      const b = bodies[j];
      const pa = at[i];
      const pb = at[j];
      if (!a || !b || !pa || !pb || (a.fixed && b.fixed)) continue;
      // One standing on a tower or the bridge above the other does not bump.
      if (Math.abs(a.feetY - b.feetY) >= body.heightSteps) continue;
      const dx = pb.x - pa.x;
      const dz = pb.z - pa.z;
      const apart = Math.hypot(dx, dz);
      if (apart >= gap) continue;
      // Standing on the very same spot: push apart west to east.
      const away = apart > 1e-6 ? { x: dx / apart, z: dz / apart } : { x: 1, z: 0 };
      const overlap = gap - apart;
      const aShare = a.fixed ? 0 : b.fixed ? 1 : 0.5;
      const movedA = { x: pa.x - away.x * overlap * aShare, z: pa.z - away.z * overlap * aShare };
      const bShare = 1 - aShare;
      const movedB = { x: pb.x + away.x * overlap * bShare, z: pb.z + away.z * overlap * bShare };
      if (aShare > 0 && canStand(movedA, a.feetY)) at[i] = movedA;
      if (bShare > 0 && canStand(movedB, b.feetY)) at[j] = movedB;
    }
  }
  return at;
}
