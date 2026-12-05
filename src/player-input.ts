// The player's input for one frame, read from the keys, the mouse and the touch controls
// (SPEC 12.1 and 17.2). While the mortar's map is open, the player stands still, and the
// only thing they can do is pick a spot (SPEC 18.13).

import { standStill } from './ai/steering';
import type { PlayerInput } from './fighters';
import type { Point } from './geometry';
import type { Controls } from './input';

export function readPlayerInput(
  controls: Controls,
  mortar: { readonly mapOpen: boolean; readonly spot: Point | null },
): PlayerInput {
  const { yaw, pitch } = controls.look;
  if (mortar.mapOpen || mortar.spot) {
    return { ...standStill, yaw, pitch, fireMortarAt: mortar.spot };
  }
  return {
    forward: controls.held('moveForward'),
    back: controls.held('moveBack'),
    left: controls.held('moveLeft'),
    right: controls.held('moveRight'),
    jump: controls.held('jump'),
    shoot: controls.held('shoot'),
    throwGrenade: controls.takePress('throwGrenade'),
    useBrush: controls.takePress('useBrush'),
    ask: controls.takeDoublePress('askGiver'),
    crouch: controls.takePress('crouch'),
    fireMortarAt: null,
    switchOrder: controls.takePress('switchOrder'),
    yaw,
    pitch,
  };
}
