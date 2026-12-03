// Saving small things in the browser's local storage: the keys (SPEC 12.1) and the best
// score (SPEC 18.8). Storage can be full or switched off, so nothing here ever stops the
// game: reading gives null, and saving does nothing.

/** The part of the browser's local storage that the game needs. Tests use a pretend one. */
export interface Store {
  getItem(name: string): string | null;
  setItem(name: string, value: string): void;
}

/** The browser's local storage, or null if the browser does not allow it. */
export function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** What is saved under a name, or null if nothing is saved or it cannot be read. */
export function readSaved(store: Store | null, name: string): unknown {
  try {
    const saved = store?.getItem(name);
    return saved ? (JSON.parse(saved) as unknown) : null;
  } catch {
    return null;
  }
}

/** Saves something under a name. Does nothing if the browser does not allow storage. */
export function writeSaved(store: Store | null, name: string, value: unknown): void {
  try {
    store?.setItem(name, JSON.stringify(value));
  } catch {
    // Storage can be full or switched off. The game still works, without saving.
  }
}
