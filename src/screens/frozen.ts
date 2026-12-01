// The frozen screen (SPEC 6 and 10.4): "You are frozen!", with 2 choices.
// - Respawn at the flag: the player respawns at once. Their team loses 5 points.
// - Wait for a medic: the player stays frozen, and can still choose to respawn at any time.

import { byId, onClick, overlay } from './page';

export interface FrozenScreen {
  show(): void;
  hide(): void;
}

export function makeFrozenScreen(onRespawn: () => void): FrozenScreen {
  const screen = overlay('frozen');
  const waiting = byId('frozen-waiting');
  const wait = byId<HTMLButtonElement>('frozen-wait');

  onClick('frozen-respawn', onRespawn);
  onClick('frozen-wait', () => {
    wait.hidden = true;
    waiting.hidden = false;
  });

  return {
    show() {
      if (screen.shown()) return;
      wait.hidden = false;
      waiting.hidden = true;
      screen.show();
    },
    hide: screen.hide,
  };
}
