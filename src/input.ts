// Reads the keyboard and the mouse (SPEC 12.1).
// Keys come from the player's key table (src/keys.ts), which they can change. The mouse turns the view while it is
// locked to the game, and the left mouse button shoots, the same as the shoot key.
// Click the game to lock the mouse. Esc unlocks it.
// The touch controls (src/touch/touch-controls.ts) press actions and turn the view through
// the same functions, so the game cannot tell a tap from a key.

import { radians } from './geometry';
import type { KeyTable } from './keys';
import { type Action, givers, mouse } from './settings';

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
  /** Locks the mouse to the game. Call it from a click. */
  lock(): void;
  /** Uses new keys, after the player changes them (SPEC 12.2). */
  setKeys(keys: KeyTable): void;
  /** Forgets every key held or pressed, for example after a pause. */
  clear(): void;
  /** Turns the view to face this way, for example at the start of a new game. */
  face(yaw: number): void;
  /** Presses an action down, like a key. seconds is the time of the press, for double presses. */
  press(action: Action, seconds: number): void;
  /** Lets go of an action, like letting go of a key. */
  release(action: Action): void;
  /** Turns the view by a drag: across turns left and right, and up and down looks up and down. */
  turn(across: number, down: number, radiansPerUnit: number): void;
}

/** The left mouse button's number in mouse events. */
const leftButton = 0;

/**
 * Starts reading the keys and the mouse. With pointerLock false (touch controls), the
 * mouse is never locked to the game.
 */
export function startControls(
  target: HTMLElement,
  startYaw: number,
  keys: KeyTable,
  pointerLock = true,
): Controls {
  const actionForKey = new Map<string, Action>();
  const setKeys = (table: KeyTable) => {
    actionForKey.clear();
    for (const [action, key] of Object.entries(table)) actionForKey.set(key, action as Action);
  };
  setKeys(keys);
  const heldActions = new Set<Action>();
  const presses = new Set<Action>();
  const doublePresses = new Set<Action>();
  const lastPressAt = new Map<Action, number>();
  const look = { yaw: startYaw, pitch: 0 };
  const mostPitch = radians(mouse.mostLookUpDownDegrees);

  const press = (action: Action, now: number) => {
    heldActions.add(action);
    presses.add(action);
    if (now - (lastPressAt.get(action) ?? -Infinity) <= givers.askDoublePressSeconds) {
      doublePresses.add(action);
      lastPressAt.delete(action); // A third press starts a new pair.
    } else {
      lastPressAt.set(action, now);
    }
  };
  const release = (action: Action) => heldActions.delete(action);
  const turn = (across: number, down: number, radiansPerUnit: number) => {
    look.yaw -= across * radiansPerUnit;
    look.pitch -= down * radiansPerUnit;
    look.pitch = Math.min(Math.max(look.pitch, -mostPitch), mostPitch);
  };

  window.addEventListener('keydown', (event) => {
    const action = actionForKey.get(event.code);
    if (!action) return;
    event.preventDefault(); // Stops Space from scrolling the page.
    if (event.repeat) return; // A key held down repeats. That is not a new press.
    press(action, event.timeStamp / 1000);
  });
  window.addEventListener('keyup', (event) => {
    const action = actionForKey.get(event.code);
    if (action) release(action);
  });
  // Let go of every key when the window loses focus, so the player does not keep walking.
  window.addEventListener('blur', () => {
    heldActions.clear();
    mouseShooting = false;
  });

  const locked = () => document.pointerLockElement === target;
  // The browser may refuse to lock the mouse (for example, too soon after Esc). That is fine:
  // the player can click again.
  // Some browsers, such as Safari on an iPad, have no pointer lock at all.
  const requestLock = () => {
    if (!pointerLock || !('requestPointerLock' in target)) return;
    Promise.resolve(target.requestPointerLock()).catch(() => undefined);
  };
  let mouseShooting = false;
  target.addEventListener('mousedown', (event) => {
    if (event.button !== leftButton) return;
    // The first click only locks the mouse. Once it is locked, the left button shoots.
    if (locked()) mouseShooting = true;
    else requestLock();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === leftButton) mouseShooting = false;
  });
  document.addEventListener('pointerlockchange', () => {
    if (!locked()) mouseShooting = false;
  });
  document.addEventListener('mousemove', (event) => {
    if (locked()) turn(event.movementX, event.movementY, mouse.turnRadiansPerPixel);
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
    lock: () => {
      if (!locked()) requestLock();
    },
    setKeys,
    clear: () => {
      heldActions.clear();
      presses.clear();
      doublePresses.clear();
      mouseShooting = false;
    },
    face: (yaw) => {
      look.yaw = yaw;
      look.pitch = 0;
    },
    press,
    release,
    turn,
  };
}
