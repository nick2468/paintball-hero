// The player's keys (SPEC 12.1 and 12.2): changing a key, putting all keys back, and
// saving them in the browser so they stay for the next game. It holds no drawing, so tests
// can check it. Keys are KeyboardEvent.code names, such as "KeyW" or "Space".

import { type Action, defaultKeys } from './settings';

export type KeyTable = Readonly<Record<Action, string>>;

/** Esc always lets go of the mouse and pauses the game. It cannot be given to an action. */
export const fixedKey = 'Escape';

/** What each action does, in the words of SPEC 12.1. The controls screen shows these. */
export const actionNames: Readonly<Record<Action, string>> = {
  moveForward: 'Move forward',
  moveBack: 'Move back',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  jump: 'Jump',
  shoot: 'Shoot (the left mouse button shoots too)',
  throwGrenade: 'Throw a grenade',
  useBrush: 'Use a brush',
  askGiver: 'Ask a giver for an item (press twice)',
  pause: 'Pause (Esc pauses too)',
  toggleSound: 'Turn the sound on or off',
  crouch: 'Crouch (tap again to stand up)',
};

/** Every action, in the order of the key table. */
export const actions = Object.keys(defaultKeys) as Action[];

/**
 * Gives an action a new key (SPEC 12.2). A key can do only one thing: if another action
 * already has the new key, the two actions swap keys. Esc cannot be used.
 */
export function changeKey(keys: KeyTable, action: Action, key: string): KeyTable {
  if (key === fixedKey) return keys;
  const other = actions.find((a) => a !== action && keys[a] === key);
  const changed = { ...keys, [action]: key };
  if (other) changed[other] = keys[action];
  return changed;
}

/** All keys back to the starting table (SPEC 12.1). */
export function resetKeys(): KeyTable {
  return { ...defaultKeys };
}

/** The part of the browser's local storage that the keys need. Tests use a pretend one. */
export interface KeyStore {
  getItem(name: string): string | null;
  setItem(name: string, value: string): void;
}

/** The browser's local storage, or null if the browser does not allow it. */
export function browserKeyStore(): KeyStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The name the keys are saved under in local storage. */
export const storageName = 'paintball-hero-keys';

/** True if a saved table has a key for every action, and no key twice. */
function isGoodTable(table: unknown): table is KeyTable {
  if (typeof table !== 'object' || table === null) return false;
  const values = actions.map((a) => (table as Record<string, unknown>)[a]);
  if (!values.every((v) => typeof v === 'string' && v !== '' && v !== fixedKey)) return false;
  return new Set(values).size === values.length;
}

/** The saved keys, or the starting keys if none are saved or the saved ones are broken. */
export function loadKeys(store: KeyStore | null): KeyTable {
  try {
    const saved = store?.getItem(storageName);
    if (!saved) return resetKeys();
    const table: unknown = JSON.parse(saved);
    if (!isGoodTable(table)) return resetKeys();
    // Keep only the actions, in case the saved table has anything extra.
    return Object.fromEntries(actions.map((a) => [a, table[a]])) as KeyTable;
  } catch {
    return resetKeys(); // Storage can be switched off in the browser.
  }
}

/** Saves the keys. Does nothing if the browser does not allow storage. */
export function saveKeys(store: KeyStore | null, keys: KeyTable): void {
  try {
    store?.setItem(storageName, JSON.stringify(keys));
  } catch {
    // Storage can be full or switched off. The keys still work for this game.
  }
}

/** A short name for a key, to show on screen: "KeyW" is "W", "Digit5" is "5". */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  if (code.startsWith('Arrow')) return `${code.slice(5)} arrow`;
  const sides = /^(Shift|Control|Alt|Meta)(Left|Right)$/.exec(code);
  if (sides) return `${sides[2]} ${sides[1]}`;
  return code;
}

/** The "Click to play" hint, made from the current keys, so it stays right after a change. */
export function hintLines(keys: KeyTable): string[] {
  const k = (a: Action) => keyLabel(keys[a]);
  return [
    'Click to play.',
    `${k('moveForward')} ${k('moveLeft')} ${k('moveBack')} ${k('moveRight')} to move, ` +
      `${k('jump')} to jump, mouse to look, ${k('shoot')} or left mouse button to shoot.`,
    `${k('throwGrenade')} throws a grenade, ${k('useBrush')} uses a brush, ` +
      `${k('askGiver')} twice asks a teammate for items.`,
    `${k('crouch')} crouches. ${k('pause')} or Esc pauses. ` +
      `${k('toggleSound')} turns the sound on or off.`,
  ];
}
