// Reads the keyboard and the mouse (SPEC 12.1).
// Keys come from the key table in src/settings.ts. The mouse turns the view while it is
// locked to the game. Click the game to lock the mouse. Esc unlocks it.

import { type Action, defaultKeys, mouse } from './settings';

export interface Controls {
  /** True while the key for this action is held down. */
  held(action: Action): boolean;
  /** Where the player is looking: yaw turns left and right, pitch looks up and down. */
  readonly look: { yaw: number; pitch: number };
  /** True while the mouse is locked to the game. */
  locked(): boolean;
}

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
  window.addEventListener('blur', () => heldActions.clear());

  const locked = () => document.pointerLockElement === target;
  target.addEventListener('click', () => {
    if (!locked()) void target.requestPointerLock();
  });
  document.addEventListener('mousemove', (event) => {
    if (!locked()) return;
    look.yaw -= event.movementX * mouse.turnRadiansPerPixel;
    look.pitch -= event.movementY * mouse.turnRadiansPerPixel;
    look.pitch = Math.min(Math.max(look.pitch, -mostPitch), mostPitch);
  });

  return { held: (action) => heldActions.has(action), look, locked };
}
