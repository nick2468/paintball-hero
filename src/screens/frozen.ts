// The frozen screen (SPEC 6 and 10.4): "You are frozen!", with 2 choices.
// - Respawn at the flag: the player respawns at once. Their team loses 5 points.
// - Wait for a medic: the player stays frozen, and can still choose to respawn at any time.

export interface FrozenScreen {
  show(): void;
  hide(): void;
}

export function makeFrozenScreen(onRespawn: () => void): FrozenScreen {
  const find = <T extends HTMLElement>(id: string): T => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`The page has no #${id}.`);
    return element as T;
  };
  const screen = find<HTMLElement>('frozen');
  const waiting = find<HTMLElement>('frozen-waiting');
  const respawn = find<HTMLButtonElement>('frozen-respawn');
  const wait = find<HTMLButtonElement>('frozen-wait');

  respawn.addEventListener('click', onRespawn);
  wait.addEventListener('click', () => {
    wait.hidden = true;
    waiting.hidden = false;
  });

  return {
    show() {
      if (!screen.hidden) return;
      wait.hidden = false;
      waiting.hidden = true;
      screen.hidden = false;
    },
    hide() {
      screen.hidden = true;
    },
  };
}
