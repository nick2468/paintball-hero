// The touch move stick (SPEC 17.2). The left thumb touches down, and the stick appears
// there. Dragging away from that spot becomes the movement keys, like W, A, X and D.
// It holds no drawing, so tests can check it.

import { keysFor, type MoveKeys } from '../movement';
import { touch } from '../settings';

/** How far the thumb has dragged from where it touched down, in points. Down is +y. */
export interface Drag {
  readonly x: number;
  readonly y: number;
}

/** The movement keys for a drag. A short drag presses nothing, so a resting thumb is still. */
export function stickKeys(drag: Drag): MoveKeys {
  const length = Math.hypot(drag.x, drag.y);
  if (length < touch.stickReachPoints * touch.stickDeadZone) return keysFor(null, 0);
  // Facing yaw 0 (north), forward is -z and right is +x. So up the screen is forward.
  return keysFor({ x: drag.x / length, z: drag.y / length }, 0);
}

/** Where to draw the stick's knob: where the thumb is, but no further than the reach. */
export function knobAt(drag: Drag): Drag {
  const length = Math.hypot(drag.x, drag.y);
  if (length <= touch.stickReachPoints) return drag;
  const scale = touch.stickReachPoints / length;
  return { x: drag.x * scale, y: drag.y * scale };
}
