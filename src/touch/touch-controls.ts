// The touch controls on an iPad (SPEC 17.2, layout chosen by James in phase 12).
// - The left half: the move stick appears where the left thumb touches down.
// - The right half: drag anywhere that is not a button to aim.
// - The buttons press their action while a finger is on them, like holding a key.
// Several fingers work at once, so the player can move, aim and shoot together.
// Everything goes through the same Controls as the keys (src/input.ts).

import type { Controls } from '../input';
import { type Action, touch } from '../settings';
import { byId } from '../screens/page';
import { knobAt, stickKeys } from './stick';

export interface TouchControls {
  /** Shows the controls while playing, and hides them on every other screen. */
  show(on: boolean): void;
  /**
   * Shows or hides a button that is there only sometimes: Mortar while the player stands
   * in reach of the mortar (SPEC 18.13), and Order while the player is the squad leader
   * (SPEC 18.14).
   */
  showButton(action: SometimesAction, on: boolean): void;
}

/** The buttons that show only sometimes. */
export type SometimesAction = 'useMortar' | 'switchOrder';

/** The 4 movement actions, in the order of the move stick's keys. */
const moves = [
  ['forward', 'moveForward'],
  ['back', 'moveBack'],
  ['left', 'moveLeft'],
  ['right', 'moveRight'],
] as const;

/** What one finger on the screen is doing. */
type Finger =
  | { kind: 'button'; action: Action; button: HTMLElement }
  | { kind: 'stick'; startX: number; startY: number }
  | { kind: 'aim'; lastX: number; lastY: number };

/**
 * Gets the page ready for a touch screen: no scrolling or zooming, the "Tap Play to start"
 * hint, and no Controls buttons (src/touch/touch.css). Then starts the touch controls.
 */
export function startTouchScreen(controls: Controls): TouchControls {
  document.body.classList.add('touch-screen');
  byId('start-touch-hint').hidden = false;
  // Safari zooms with 2 fingers even when the page says not to, unless this is stopped.
  document.addEventListener('gesturestart', (event) => event.preventDefault());
  return startTouchControls(controls);
}

function startTouchControls(controls: Controls): TouchControls {
  const layer = byId('touch');
  const stick = byId('touch-stick');
  const knob = byId('touch-knob');
  const ringSize = `${touch.stickReachPoints * 2}px`;
  stick.style.width = ringSize;
  stick.style.height = ringSize;
  const fingers = new Map<number, Finger>();
  const hasFinger = (kind: Finger['kind']) => [...fingers.values()].some((f) => f.kind === kind);

  const moveStick = (x: number, y: number) => {
    const keys = stickKeys({ x, y });
    for (const [key, action] of moves) {
      if (keys[key] && !controls.held(action)) controls.press(action, 0);
      if (!keys[key]) controls.release(action);
    }
    const at = knobAt({ x, y });
    knob.style.transform = `translate(${at.x}px, ${at.y}px)`;
  };

  const letGo = (id: number) => {
    const finger = fingers.get(id);
    fingers.delete(id);
    if (finger?.kind === 'button') {
      controls.release(finger.action);
      finger.button.classList.remove('down');
    }
    if (finger?.kind === 'stick') {
      moveStick(0, 0);
      stick.hidden = true;
    }
  };

  layer.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-touch]');
    let finger: Finger;
    if (button) {
      const action = button.dataset.touch as Action;
      controls.press(action, event.timeStamp / 1000);
      button.classList.add('down');
      finger = { kind: 'button', action, button };
    } else if (event.clientX < window.innerWidth / 2) {
      if (hasFinger('stick')) return;
      finger = { kind: 'stick', startX: event.clientX, startY: event.clientY };
      stick.style.left = `${event.clientX}px`;
      stick.style.top = `${event.clientY}px`;
      stick.hidden = false;
      moveStick(0, 0);
    } else {
      if (hasFinger('aim')) return;
      finger = { kind: 'aim', lastX: event.clientX, lastY: event.clientY };
    }
    // A finger's moves keep coming to the controls, even if it slides off a button: the
    // browser sends a touch's moves to where it touched down.
    fingers.set(event.pointerId, finger);
  });

  layer.addEventListener('pointermove', (event) => {
    const finger = fingers.get(event.pointerId);
    if (finger?.kind === 'stick') {
      moveStick(event.clientX - finger.startX, event.clientY - finger.startY);
    } else if (finger?.kind === 'aim') {
      controls.turn(
        event.clientX - finger.lastX,
        event.clientY - finger.lastY,
        touch.turnRadiansPerPoint,
      );
      finger.lastX = event.clientX;
      finger.lastY = event.clientY;
    }
  });

  layer.addEventListener('pointerup', (event) => letGo(event.pointerId));
  layer.addEventListener('pointercancel', (event) => letGo(event.pointerId));
  // A long press would open a menu. The game has no use for it.
  layer.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    show(on) {
      layer.hidden = !on;
      if (!on) for (const id of [...fingers.keys()]) letGo(id);
    },
    showButton(action, on) {
      const button = layer.querySelector<HTMLElement>(`[data-touch="${action}"]`);
      if (button) button.hidden = !on;
    },
  };
}
