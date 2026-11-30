// Reads the keyboard and the mouse (SPEC 12.1).
// Keys come from the key table in src/settings.ts. The mouse turns the view while it is
// locked to the game, and the left mouse button shoots, the same as the shoot key.
// Click the game to lock the mouse. Esc unlocks it.

import { type Action, defaultKeys, givers, mouse } from './settings';

export interface Controls {
  /** True while the key for this action is held down. */
  held(action: Action): boolean;
  /** True once for each press of the key for this action, then false until the next press. */
  takePress(action: Action): boolean;
  /**
   * True once when the key for this action is pressed twice quickly (SPEC 7.2: the ask
   * key, within the double-press time), then false until the next double press.
   */
  takeDoublePress(action: Action): boolean;
  /** Where the player is looking: yaw turns left and right, pitch looks up and down. */
  readonly look: { yaw: number; pitch: number };
  /** True while the mouse is locked to the game. */
  locked(): boolean;
  /** Lets go of the mouse, for example so the player can click buttons. */
  unlock(): void;
}

/** The left mouse button's number in mouse events. */
const leftButton = 0;

export function startControls(target: HTMLElement, startYaw: number): Controls {
  const actionForKey = new Map<string, Action>();
  for (const [action, key] of Object.entries(defaultKeys)) {
    actionForKey.set(key, action as Action);
  }
  const heldActions = new Set<Action>();
  const presses = new Set<Action>();
  const doublePresses = new Set<Action>();
  const lastPressAt = new Map<Action, number>();
  const look = { yaw: startYaw, pitch: 0 };
  const mostPitch = (mouse.mostLookUpDownDegrees * Math.PI) / 180;

  window.addEventListener('keydown', (event) => {
    const action = actionForKey.get(event.code);
    if (!action) return;
    heldActions.add(action);
    event.preventDefault(); // Stops Space from scrolling the page.
    if (event.repeat) return; // A key held down repeats. That is not a new press.
    presses.add(action);
    const now = event.timeStamp / 1000;
    if (now - (lastPressAt.get(action) ?? -Infinity) <= givers.askDoublePressSeconds) {
      doublePresses.add(action);
      lastPressAt.delete(action); // A third press starts a new pair.
    } else {
      lastPressAt.set(action, now);
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = actionForKey.get(event.code);
    if (action) heldActions.delete(action);
  });
  // Let go of every key when the window loses focus, so the player does not keep walking.
  window.addEventListener('blur', () => {
    heldActions.clear();
    mouseShooting = false;
  });

  const locked = () => document.pointerLockElement === target;
  let mouseShooting = false;
  target.addEventListener('mousedown', (event) => {
    if (event.button !== leftButton) return;
    // The first click only locks the mouse. Once it is locked, the left button shoots.
    if (locked()) mouseShooting = true;
    else void target.requestPointerLock();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === leftButton) mouseShooting = false;
  });
  document.addEventListener('pointerlockchange', () => {
    if (!locked()) mouseShooting = false;
  });
  document.addEventListener('mousemove', (event) => {
    if (!locked()) return;
    look.yaw -= event.movementX * mouse.turnRadiansPerPixel;
    look.pitch -= event.movementY * mouse.turnRadiansPerPixel;
    look.pitch = Math.min(Math.max(look.pitch, -mostPitch), mostPitch);
  });

  return {
    held: (action) => heldActions.has(action) || (action === 'shoot' && mouseShooting),
    takePress: (action) => presses.delete(action),
    takeDoublePress: (action) => doublePresses.delete(action),
    look,
    locked,
    unlock: () => {
      if (locked()) document.exitPointerLock();
    },
  };
}
