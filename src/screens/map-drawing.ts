// Draws the field from above on a 2D canvas, for the mortar's map (SPEC 18.13, question
// 25). It reads the same layout as the 3D field (src/field/layout.ts), so the two always
// match. It uses no Three.js.
//
// The map stands up tall, with red's end at the bottom and blue's at the top (James, play
// test). So up the map is east, the way red looks towards blue, and right is south.

import { palette } from '../draw/palette';
import {
  areaBorders,
  bases,
  bridge,
  flagCircleRadius,
  type ObstacleKind,
  obstacleFootprint,
  obstacles,
  riverCentreLine,
  type TeamName,
  teams,
  towerFootprint,
  towers,
} from '../field/layout';
import type { Point, Rect } from '../geometry';
import { field, mortar, river } from '../settings';

/** What the map shows besides the field. */
export interface MapDots {
  readonly team: TeamName;
  /** The player's own team. */
  readonly teammates: readonly { readonly at: Point; readonly isPlayer: boolean }[];
  /** Only the enemies that the player's team can see now. */
  readonly enemies: readonly Point[];
}

const scale = mortar.mapPixelsPerStep;
/** The map stands up tall: the field's width goes across, and its length goes up. */
export const mapWidthPixels = field.widthSteps * scale;
export const mapHeightPixels = field.lengthSteps * scale;

const obstacleColours: Readonly<Record<ObstacleKind, string>> = {
  wall: palette.brick,
  log: palette.log,
  crate: palette.crate,
  barrels: palette.barrel,
  rock: palette.rock,
  bush: palette.bush,
};

function fillRect(ctx: CanvasRenderingContext2D, r: Rect, colour: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(
    r.minX * scale,
    r.minZ * scale,
    (r.maxX - r.minX) * scale,
    (r.maxZ - r.minZ) * scale,
  );
}

function circle(ctx: CanvasRenderingContext2D, at: Point, radiusSteps: number): void {
  ctx.beginPath();
  ctx.arc(at.x * scale, at.z * scale, radiusSteps * scale, 0, Math.PI * 2);
}

/**
 * Turns the canvas so the rest of this file can draw in field steps (x east, z south)
 * times the scale, and it comes out standing up: east goes up, south goes right.
 */
function standUp(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(0, -1, 1, 0, 0, mapHeightPixels);
}

/** The field itself: grass, areas, river, bridge, towers, obstacles, flag circles, mortars. */
function drawField(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = palette.grass;
  ctx.fillRect(0, 0, field.lengthSteps * scale, field.widthSteps * scale);
  ctx.globalAlpha = 0.25;
  fillRect(
    ctx,
    { minX: 0, maxX: areaBorders.farRedEnd, minZ: 0, maxZ: field.widthSteps },
    palette.farRedTint,
  );
  const farBlue = {
    minX: areaBorders.blueFlagEnd,
    maxX: field.lengthSteps,
    minZ: 0,
    maxZ: field.widthSteps,
  };
  fillRect(ctx, farBlue, palette.farBlueTint);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  for (const x of [
    areaBorders.farRedEnd,
    areaBorders.redFlagEnd,
    areaBorders.noMansLandEnd,
    areaBorders.blueFlagEnd,
  ]) {
    ctx.beginPath();
    ctx.moveTo(x * scale, 0);
    ctx.lineTo(x * scale, field.widthSteps * scale);
    ctx.stroke();
  }
  ctx.strokeStyle = palette.water;
  ctx.lineWidth = river.widthSteps * scale;
  ctx.beginPath();
  riverCentreLine(20).forEach((p, i) =>
    i === 0 ? ctx.moveTo(p.x * scale, p.z * scale) : ctx.lineTo(p.x * scale, p.z * scale),
  );
  ctx.stroke();
  fillRect(ctx, bridge, palette.wood);
  for (const t of towers) fillRect(ctx, towerFootprint(t), palette.woodDark);
  for (const o of obstacles) fillRect(ctx, obstacleFootprint(o), obstacleColours[o.kind]);
  for (const team of teams) {
    const b = bases[team];
    ctx.strokeStyle = palette[team];
    ctx.lineWidth = 2;
    circle(ctx, b.flagPole, flagCircleRadius);
    ctx.stroke();
    const half = mortar.sizeSteps / 2;
    const m = b.mortar;
    fillRect(
      ctx,
      { minX: m.x - half, maxX: m.x + half, minZ: m.z - half, maxZ: m.z + half },
      palette[team],
    );
  }
}

/** Draws the whole map: the field, then the dots on top. */
export function drawMap(ctx: CanvasRenderingContext2D, dots: MapDots): void {
  standUp(ctx);
  drawField(ctx);
  const enemy = dots.team === 'red' ? 'blue' : 'red';
  for (const at of dots.enemies) {
    ctx.fillStyle = palette[enemy];
    circle(ctx, at, mortar.mapDotSteps);
    ctx.fill();
  }
  for (const mate of dots.teammates) {
    ctx.fillStyle = palette[dots.team];
    circle(ctx, mate.at, mate.isPlayer ? mortar.mapPlayerDotSteps : mortar.mapDotSteps);
    ctx.fill();
    if (mate.isPlayer) {
      ctx.strokeStyle = palette.borderLine;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/**
 * The spot on the field at a place on the map, given as how far across (0 at the left, 1
 * at the right) and how far down (0 at the top, 1 at the bottom).
 */
export function fieldSpotOnMap(across: number, down: number): Point {
  return { x: (1 - down) * field.lengthSteps, z: across * field.widthSteps };
}

/** The spot on the field under a click on the map. */
export function fieldSpotAt(map: HTMLCanvasElement, clientX: number, clientY: number): Point {
  const box = map.getBoundingClientRect();
  return fieldSpotOnMap((clientX - box.left) / box.width, (clientY - box.top) / box.height);
}
