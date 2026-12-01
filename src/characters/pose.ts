// How a character model stands: legs swinging while they run, and folded down while they
// crouch (James, play test). The swing follows how far the character has moved, so a
// faster character's legs swing faster.

import { radians } from '../geometry';
import { pose } from '../settings';
import { type CharacterModel, hipY } from './model';

/** How far along a stride the legs are, from how far the character has run, in turns. */
export function strideAfter(stride: number, movedSteps: number): number {
  return (stride + movedSteps / pose.strideSteps) % 1;
}

/** The angle of the left leg at a point in the stride. The right leg swings the other way. */
export function legSwing(stride: number): number {
  return Math.sin(stride * Math.PI * 2) * radians(pose.legSwingDegrees);
}

/** Puts a model's legs and upper body in their pose for this frame. */
export function showPose(
  model: CharacterModel,
  look: { readonly crouching: boolean; readonly stride: number; readonly running: boolean },
): void {
  const swing = look.running ? legSwing(look.stride) : 0;
  const legScale = look.crouching ? pose.crouchLegScale : 1;
  model.legs.forEach((leg, i) => {
    leg.rotation.x = i === 0 ? swing : -swing;
    leg.scale.y = legScale;
    leg.position.y = hipY * legScale;
  });
  // The upper body sits on top of the legs, and leans forward at the hips while crouching.
  // Leaning turns it round its own bottom, so move it back to keep the hips in place.
  const lean = look.crouching ? radians(pose.crouchLeanDegrees) : 0;
  model.upper.rotation.x = -lean;
  model.upper.position.y = hipY * (legScale - 1) + hipY * (1 - Math.cos(lean));
  model.upper.position.z = hipY * Math.sin(lean);
}
