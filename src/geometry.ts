// Simple flat shapes on the field, seen from above, and checks for whether they overlap.
// This is the one home for these checks. Later phases build collisions on top of it.
//
// Positions use field steps: x runs west to east (0 to 120), z runs north to south (0 to 70).

/** A point on the field. */
export interface Point {
  readonly x: number;
  readonly z: number;
}

/** A box seen from above, with sides along the x and z directions. */
export interface Rect {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A circle seen from above. */
export interface Circle {
  readonly centre: Point;
  readonly radius: number;
}

/** Makes a box from its centre and its full size in each direction. */
export function rectAround(centre: Point, sizeX: number, sizeZ: number): Rect {
  return {
    minX: centre.x - sizeX / 2,
    maxX: centre.x + sizeX / 2,
    minZ: centre.z - sizeZ / 2,
    maxZ: centre.z + sizeZ / 2,
  };
}

/** True if the two boxes share any area. Boxes that only touch do not overlap. */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;
}

/** True if the box and the circle share any area. */
export function rectOverlapsCircle(rect: Rect, circle: Circle): boolean {
  const nearestX = clamp(circle.centre.x, rect.minX, rect.maxX);
  const nearestZ = clamp(circle.centre.z, rect.minZ, rect.maxZ);
  return distance({ x: nearestX, z: nearestZ }, circle.centre) < circle.radius;
}

/** The straight-line distance between two points. */
export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** Keeps a number between a lowest and a highest value. */
export function clamp(value: number, lowest: number, highest: number): number {
  return Math.min(Math.max(value, lowest), highest);
}

/** Turns an angle in degrees into radians, which Math.sin and Three.js use. */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
