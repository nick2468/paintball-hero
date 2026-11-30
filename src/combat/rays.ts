// Checks for where a short straight line (a "segment") first touches a box or a standing
// cylinder. Paintballs use these to find what they hit. This is the one home for these
// checks. It holds no 3D drawing, so tests can check it.
//
// Positions use field steps: x runs west to east, z runs north to south, y is height.

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A box with sides along x, y and z. */
export interface Box3 {
  readonly min: Point3;
  readonly max: Point3;
}

/** A standing cylinder, such as a character's body. */
export interface Cylinder {
  readonly centreX: number;
  readonly centreZ: number;
  readonly radius: number;
  readonly bottom: number;
  readonly top: number;
}

/** A point part way along a segment: t = 0 is the start, t = 1 is the end. */
export function pointAlong(from: Point3, to: Point3, t: number): Point3 {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  };
}

/**
 * Where the segment first touches the box, as a number from 0 to 1, or null if it does not.
 * It checks each pair of opposite faces in turn (the "slab" method).
 */
export function segmentHitsBox(from: Point3, to: Point3, box: Box3): number | null {
  let enter = 0;
  let leave = 1;
  for (const axis of ['x', 'y', 'z'] as const) {
    const start = from[axis];
    const move = to[axis] - start;
    const low = box.min[axis];
    const high = box.max[axis];
    if (move === 0) {
      if (start < low || start > high) return null;
      continue;
    }
    let tLow = (low - start) / move;
    let tHigh = (high - start) / move;
    if (tLow > tHigh) [tLow, tHigh] = [tHigh, tLow];
    enter = Math.max(enter, tLow);
    leave = Math.min(leave, tHigh);
    if (enter > leave) return null;
  }
  return enter;
}

/** Where the segment first touches the cylinder, as a number from 0 to 1, or null. */
export function segmentHitsCylinder(from: Point3, to: Point3, c: Cylinder): number | null {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const fx = from.x - c.centreX;
  const fz = from.z - c.centreZ;
  const inside = (p: Point3) =>
    Math.hypot(p.x - c.centreX, p.z - c.centreZ) <= c.radius && p.y >= c.bottom && p.y <= c.top;

  const candidates: number[] = [0];
  // Where the segment crosses the round side: solve |f + t d| = radius for t.
  const a = dx * dx + dz * dz;
  if (a > 0) {
    const b = 2 * (fx * dx + fz * dz);
    const c2 = fx * fx + fz * fz - c.radius * c.radius;
    const root = b * b - 4 * a * c2;
    if (root >= 0) {
      const s = Math.sqrt(root);
      candidates.push((-b - s) / (2 * a), (-b + s) / (2 * a));
    }
  }
  // Where the segment crosses the top or the bottom.
  const dy = to.y - from.y;
  if (dy !== 0) candidates.push((c.top - from.y) / dy, (c.bottom - from.y) / dy);

  const small = 1e-9;
  const hits = candidates
    .filter((t) => t >= 0 && t <= 1)
    .filter((t) => {
      const p = pointAlong(from, to, t);
      return (
        Math.hypot(p.x - c.centreX, p.z - c.centreZ) <= c.radius + small &&
        p.y >= c.bottom - small &&
        p.y <= c.top + small
      );
    });
  if (hits.length === 0) return inside(to) ? 1 : null;
  return Math.min(...hits);
}
