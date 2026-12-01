// The one path-finding module (SPEC 11.4). It finds a way across the field around
// obstacles and over the bridge, and never through the river. It holds no 3D drawing, so
// tests can check it.
//
// How it works: the field is split into a grid of small squares. A square is open if a
// character can stand in its middle (src/collision.ts decides). The A* ("A star") method
// finds the shortest way through open squares, moving to any of the 8 squares around.
// Then the path is smoothed: it skips corners wherever a straight line is open.
//
// Tower ladders: a path to a tower platform ends at the foot of the ladder, then the top.
// The movement rules climb the ladder when the character walks into it (src/movement.ts).
// So other paths keep away from the foot of each ladder: no climbing by accident.

import { canStand } from '../collision';
import { ladderFoot, ladderTop, type Tower, towerFootprint, towers } from '../field/layout';
import { distance, type Point } from '../geometry';
import { ai, body, field, tower } from '../settings';

const cell = ai.pathGridSteps;
const columns = Math.round(field.lengthSteps / cell);
const rows = Math.round(field.widthSteps / cell);

/** The middle of a grid square. */
function centreOf(column: number, row: number): Point {
  return { x: (column + 0.5) * cell, z: (row + 0.5) * cell };
}

function squareOf(at: Point): { column: number; row: number } {
  return {
    column: Math.min(columns - 1, Math.max(0, Math.floor(at.x / cell))),
    row: Math.min(rows - 1, Math.max(0, Math.floor(at.z / cell))),
  };
}

/** The tower whose ladder foot is near this spot, where walking on could start a climb. */
export function ladderFootNear(at: Point): Tower | null {
  const near = tower.ladderReachSteps + body.radiusSteps;
  return towers.find((t) => distance(at, ladderFoot(t)) < near) ?? null;
}

/** Which squares are open, worked out once when the game starts. */
const open: Uint8Array = (() => {
  const grid = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = centreOf(column, row);
      grid[row * columns + column] = canStand(at, 0) && !ladderFootNear(at) ? 1 : 0;
    }
  }
  return grid;
})();

function isOpen(column: number, row: number): boolean {
  return (
    column >= 0 && row >= 0 && column < columns && row < rows && open[row * columns + column] === 1
  );
}

/** True if a spot on the ground is open for walking. */
export function walkable(at: Point): boolean {
  const { column, row } = squareOf(at);
  return isOpen(column, row);
}

/** The nearest open square to a spot, searching outwards. */
function nearestOpen(at: Point): { column: number; row: number } | null {
  const start = squareOf(at);
  for (let r = 0; r < 20; r++) {
    for (let dr = -r; dr <= r; dr++) {
      for (let dc = -r; dc <= r; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== r) continue;
        if (isOpen(start.column + dc, start.row + dr))
          return { column: start.column + dc, row: start.row + dr };
      }
    }
  }
  return null;
}

/** True if every square along a straight line is open. Used to smooth paths. */
export function clearLine(from: Point, to: Point): boolean {
  const steps = Math.ceil(distance(from, to) / (cell / 2));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!walkable({ x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }))
      return false;
  }
  return true;
}

/** A small heap: always gives back the square with the lowest cost first. */
class Heap {
  private readonly items: { key: number; cost: number }[] = [];
  get size(): number {
    return this.items.length;
  }
  push(key: number, cost: number): void {
    const items = this.items;
    items.push({ key, cost });
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const a = items[i];
      const b = items[parent];
      if (!a || !b || b.cost <= a.cost) break;
      items[i] = b;
      items[parent] = a;
      i = parent;
    }
  }
  pop(): number {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0 && last) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        if ((items[left]?.cost ?? Infinity) < (items[smallest]?.cost ?? Infinity)) smallest = left;
        if ((items[right]?.cost ?? Infinity) < (items[smallest]?.cost ?? Infinity))
          smallest = right;
        if (smallest === i) break;
        const a = items[i];
        const b = items[smallest];
        if (!a || !b) break;
        items[i] = b;
        items[smallest] = a;
        i = smallest;
      }
    }
    return top?.key ?? -1;
  }
}

const neighbours = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

/** Finds the shortest way through open squares (A*). Gives the squares' middles, start to end. */
function search(from: Point, to: Point): Point[] | null {
  const start = nearestOpen(from);
  const goal = nearestOpen(to);
  if (!start || !goal) return null;
  const startKey = start.row * columns + start.column;
  const goalKey = goal.row * columns + goal.column;
  const cost = new Float64Array(columns * rows).fill(Infinity);
  const cameFrom = new Int32Array(columns * rows).fill(-1);
  const guess = (key: number) => {
    // The straight-line distance, which never guesses too much ("octile" distance).
    const dc = Math.abs((key % columns) - goal.column);
    const dr = Math.abs(Math.floor(key / columns) - goal.row);
    return Math.max(dc, dr) + (Math.SQRT2 - 1) * Math.min(dc, dr);
  };
  const heap = new Heap();
  cost[startKey] = 0;
  heap.push(startKey, guess(startKey));
  while (heap.size > 0) {
    const key = heap.pop();
    if (key === goalKey) break;
    const column = key % columns;
    const row = Math.floor(key / columns);
    for (const [dc, dr, step] of neighbours) {
      const c = column + dc;
      const r = row + dr;
      if (!isOpen(c, r)) continue;
      // No cutting corners past a blocked square.
      if (dc !== 0 && dr !== 0 && (!isOpen(column + dc, row) || !isOpen(column, row + dr)))
        continue;
      const next = r * columns + c;
      const newCost = (cost[key] ?? Infinity) + step;
      if (newCost < (cost[next] ?? Infinity)) {
        cost[next] = newCost;
        cameFrom[next] = key;
        heap.push(next, newCost + guess(next));
      }
    }
  }
  if (cameFrom[goalKey] === -1 && goalKey !== startKey) return null;
  const squares: Point[] = [];
  for (let key = goalKey; key !== -1; key = cameFrom[key] ?? -1) {
    squares.push(centreOf(key % columns, Math.floor(key / columns)));
    if (key === startKey) break;
  }
  return squares.reverse();
}

/** Skips every point that a straight, open line can go past. */
function smooth(points: readonly Point[]): Point[] {
  const first = points[0];
  if (!first) return [];
  const kept: Point[] = [first];
  let from = first;
  for (let i = 1; i < points.length; i++) {
    const next = points[i + 1];
    const here = points[i];
    if (!here) continue;
    if (!next || !clearLine(from, next)) {
      kept.push(here);
      from = here;
    }
  }
  return kept;
}

/**
 * A path from one spot on the ground to another: the spots to walk to, in order, not
 * counting the start. Null if there is no way there.
 */
export function findPath(from: Point, to: Point): Point[] | null {
  if (clearLine(from, to) && walkable(to)) return [to];
  const squares = search(from, to);
  if (!squares) return null;
  const path = smooth([from, ...squares]).slice(1);
  // End on the exact spot asked for, if a character can stand there.
  if (walkable(to)) path[path.length - 1] = to;
  return path;
}

/** A path up onto a tower platform: to the foot of the ladder, then up to the top. */
export function pathUpTower(from: Point, tower: Tower): Point[] | null {
  const foot = ladderFoot(tower);
  // Other paths keep away from the ladder foot, so this one steps onto it at the end.
  const toFoot = findPath(from, foot);
  return toFoot ? [...toFoot, foot, ladderTop(tower)] : null;
}

/** True if a spot is on a tower platform. */
export function onTowerArea(at: Point, tower: Tower): boolean {
  const area = towerFootprint(tower);
  return at.x >= area.minX && at.x <= area.maxX && at.z >= area.minZ && at.z <= area.maxZ;
}
