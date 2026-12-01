// The progress ring round the aiming dot (SPEC 10.2). It holds no drawing, so tests can
// check it. The HUD draws the ring (src/screens/hud.ts).

import type { Fighter, GameState } from './game';
import { brush, flag, movement } from './settings';

/**
 * How full the progress ring is, from 0 to 1: while the player waits in the enemy flag
 * circle, uses a brush, or climbs a ladder. Null hides the ring.
 */
export function progressRing(state: Pick<GameState, 'pickUpSeconds'>, me: Fighter): number | null {
  const waited = state.pickUpSeconds[me.info.id];
  if (waited !== undefined && waited > 0) return waited / flag.pickUpSeconds;
  if (me.brushing) return 1 - me.brushing.secondsLeft / brush.useSeconds;
  const climb = me.mover.climb;
  if (climb) return climb.elapsedSeconds / movement.ladderClimbSeconds;
  return null;
}
