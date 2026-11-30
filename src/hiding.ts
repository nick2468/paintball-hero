// Hiding in bushes (SPEC 7.6). A character inside a bush is hidden: enemies cannot see
// them. When a hidden character fires a shot or throws a grenade, they become visible,
// and stay visible until they leave that bush and go into a different one.
// It holds no 3D drawing, so tests can check it.

import { obstacleFootprint, obstacles } from './field/layout';
import type { Point } from './geometry';

/** The bushes, by their place in the obstacle list. */
const bushes = obstacles
  .map((o, index) => ({ index, o }))
  .filter(({ o }) => o.kind === 'bush')
  .map(({ index, o }) => ({ index, rect: obstacleFootprint(o) }));

/** Which bush a spot is inside, as its place in the obstacle list, or null. */
export function bushAt(at: Point): number | null {
  const found = bushes.find(
    ({ rect }) => at.x >= rect.minX && at.x <= rect.maxX && at.z >= rect.minZ && at.z <= rect.maxZ,
  );
  return found ? found.index : null;
}

/** The bush a character gave themselves away in, or null. */
export type GaveAwayIn = number | null;

/** A character fires or throws: if they are in a bush, that bush no longer hides them. */
export function afterFiring(at: Point): GaveAwayIn {
  return bushAt(at);
}

/** True if a character at this spot is hidden from enemies. */
export function isHidden(at: Point, gaveAwayIn: GaveAwayIn): boolean {
  const bush = bushAt(at);
  return bush !== null && bush !== gaveAwayIn;
}
