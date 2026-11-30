// How a gun fires when the shoot button is pressed (SPEC 5.1 and 5.2).
// It holds no 3D drawing, so tests can check it.
//
// - Tap the shoot button: fire 1 shot.
// - Sub-machine gun and machine gun only: tap, then press again within a short time and
//   hold. The gun fires automatically until the button is let go.
// - Each gun fires no faster than its shots per second.
// - With 0 paintballs, the gun clicks and does not fire.

import { autoFireDoublePressSeconds, type GunSettings } from '../settings';

export interface TriggerState {
  /** Was the shoot button held last time? */
  readonly held: boolean;
  /** When the shoot button was last let go, in game seconds. */
  readonly lastLetGoAt: number;
  /** True while automatic fire is on. */
  readonly automatic: boolean;
  /** The gun cannot fire again before this time, in game seconds. */
  readonly readyAt: number;
}

export interface TriggerResult {
  readonly state: TriggerState;
  /** True if the gun fires 1 shot now. */
  readonly fires: boolean;
  /** True if the gun clicks because it has no paintballs. */
  readonly clicks: boolean;
}

export const restingTrigger: TriggerState = {
  held: false,
  lastLetGoAt: -Infinity,
  automatic: false,
  readyAt: 0,
};

/**
 * Works out what the gun does now.
 * - held: is the shoot button held now?
 * - allowed: false while the character carries a flag, uses a brush or is frozen.
 */
export function pullTrigger(
  state: TriggerState,
  now: number,
  held: boolean,
  gun: GunSettings,
  paintballs: number,
  allowed: boolean,
): TriggerResult {
  const pressed = held && !state.held;
  const letGo = !held && state.held;
  let { lastLetGoAt, automatic, readyAt } = state;
  let fires = false;
  let clicks = false;

  if (pressed) {
    automatic = gun.automatic && now - lastLetGoAt <= autoFireDoublePressSeconds;
  }
  const wantsShot = pressed || (held && automatic);
  if (wantsShot && allowed) {
    if (paintballs <= 0) {
      clicks = pressed; // Click once for each press, not on every frame.
    } else if (now >= readyAt) {
      fires = true;
      readyAt = now + 1 / gun.shotsPerSecond;
    }
  }
  if (letGo) {
    lastLetGoAt = now;
    automatic = false;
  }
  return { state: { held, lastLetGoAt, automatic, readyAt }, fires, clicks };
}
