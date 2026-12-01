import { describe, expect, it } from 'vitest';
import {
  changeKey,
  hintLines,
  keyLabel,
  type KeyStore,
  loadKeys,
  resetKeys,
  saveKeys,
  storageName,
} from '../../src/keys';
import { defaultKeys } from '../../src/settings';

/** A pretend local storage. */
function store(start: Record<string, string> = {}): KeyStore & { data: Record<string, string> } {
  const data = { ...start };
  return {
    data,
    getItem: (name) => data[name] ?? null,
    setItem: (name, value) => {
      data[name] = value;
    },
  };
}

describe('keys (SPEC 12.2)', () => {
  it('gives an action a new, unused key', () => {
    const keys = changeKey(resetKeys(), 'jump', 'KeyJ');
    expect(keys.jump).toBe('KeyJ');
    expect(keys.moveForward).toBe('KeyW');
  });
  it('swaps the two keys when the new key is already used', () => {
    const keys = changeKey(resetKeys(), 'jump', 'KeyW');
    expect(keys.jump).toBe('KeyW');
    expect(keys.moveForward).toBe('KeyS');
    expect(new Set(Object.values(keys)).size).toBe(Object.keys(keys).length);
  });
  it('does not let an action use Esc', () => {
    expect(changeKey(resetKeys(), 'jump', 'Escape')).toEqual(resetKeys());
  });
  it('resets every key to the starting table', () => {
    expect(resetKeys()).toEqual(defaultKeys);
  });
  it('saves the keys and loads them back', () => {
    const s = store();
    const keys = changeKey(resetKeys(), 'useBrush', 'KeyH');
    saveKeys(s, keys);
    expect(s.data[storageName]).toBeDefined();
    expect(loadKeys(s)).toEqual(keys);
  });
  it('uses the starting keys when nothing is saved, or the saved keys are broken', () => {
    expect(loadKeys(store())).toEqual(defaultKeys);
    expect(loadKeys(null)).toEqual(defaultKeys);
    expect(loadKeys(store({ [storageName]: 'not json' }))).toEqual(defaultKeys);
    const twice = { ...defaultKeys, jump: 'KeyW' }; // W used twice.
    expect(loadKeys(store({ [storageName]: JSON.stringify(twice) }))).toEqual(defaultKeys);
    const missing = { ...defaultKeys, jump: undefined };
    expect(loadKeys(store({ [storageName]: JSON.stringify(missing) }))).toEqual(defaultKeys);
  });
  it('keeps working when the browser refuses storage', () => {
    const refuses: KeyStore = {
      getItem: () => {
        throw new Error('no storage');
      },
      setItem: () => {
        throw new Error('no storage');
      },
    };
    expect(loadKeys(refuses)).toEqual(defaultKeys);
    expect(() => saveKeys(refuses, resetKeys())).not.toThrow();
  });
  it('gives keys short names', () => {
    expect(keyLabel('KeyW')).toBe('W');
    expect(keyLabel('Digit5')).toBe('5');
    expect(keyLabel('Space')).toBe('Space');
    expect(keyLabel('ArrowUp')).toBe('Up arrow');
    expect(keyLabel('ShiftLeft')).toBe('Left Shift');
  });
  it('makes the hint from the current keys', () => {
    expect(hintLines(resetKeys())[1]).toContain('W A X D to move, S to jump');
    const changed = changeKey(resetKeys(), 'jump', 'KeyJ');
    expect(hintLines(changed)[1]).toContain('J to jump');
  });
});
