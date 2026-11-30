// Reads the keyboard and the mouse (SPEC 12.1).
// Keys come from the key table in src/settings.ts. The mouse turns the view while it is
// locked to the game, and the left mouse button shoots, the same as the shoot key.
// Click the game to lock the mouse. Esc unlocks it.

import { type Action, defaultKeys, mouse } from './settings';

export interface Controls {
  /** True while the key for this action is held down. */
  held(action: Action): boolean;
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
  const look = { yaw: startYaw, pitch: 0 };
  const mostPitch = (mouse.mostLookUpDownDegrees * Math.PI) / 180;

  window.addEventListener('keydown', (event) => {
    const action = actionForKey.get(event.code);
    if (!action) return;
    heldActions.add(action);
    event.preventDefault(); // Stops Space from scrolling the page.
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
    look,
    locked,
    unlock: () => {
      if (locked()) document.exitPointerLock();
    },
  };
}
