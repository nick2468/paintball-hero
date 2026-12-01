// The controls screen (SPEC 10.4 and 12.2): the key table, with a button for each key.
// Click a key's button, then press the new key. Esc cancels. "Reset" puts every key back.
// The key rules (swapping, saving) live in src/keys.ts.

import { actionNames, actions, changeKey, fixedKey, keyLabel, type KeyTable } from '../keys';
import type { Action } from '../settings';
import { byId, onClick, type Overlay, overlay } from './page';

export interface ControlsScreen extends Overlay {
  /** True while the screen waits for the player to press a new key. */
  waitingForKey(): boolean;
}

export function makeControlsScreen(on: {
  keys: () => KeyTable;
  change: (keys: KeyTable) => void;
  reset: () => void;
  back: () => void;
}): ControlsScreen {
  const screen = overlay('controls');
  const rows = byId('controls-keys');
  let waitingFor: Action | null = null;

  function draw(): void {
    const keys = on.keys();
    rows.replaceChildren(
      ...actions.map((action) => {
        const row = document.createElement('tr');
        const name = document.createElement('td');
        name.textContent = actionNames[action];
        const cell = document.createElement('td');
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.action = action;
        button.textContent = action === waitingFor ? 'Press a key…' : keyLabel(keys[action]);
        button.addEventListener('click', () => {
          waitingFor = action;
          draw();
        });
        cell.append(button);
        row.append(name, cell);
        return row;
      }),
    );
  }

  // Catch the new key before the game's own key handling sees it.
  window.addEventListener(
    'keydown',
    (event) => {
      if (!waitingFor || !screen.shown()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.code !== fixedKey) on.change(changeKey(on.keys(), waitingFor, event.code));
      waitingFor = null;
      draw();
    },
    { capture: true },
  );

  onClick('controls-reset', () => {
    waitingFor = null;
    on.reset();
    draw();
  });
  onClick('controls-back', () => {
    waitingFor = null;
    on.back();
  });

  return {
    show() {
      waitingFor = null;
      draw();
      screen.show();
    },
    hide: screen.hide,
    shown: screen.shown,
    waitingForKey: () => waitingFor !== null,
  };
}
