// Pretend local storage for the unit tests, shared by the keys and the best score.

import type { Store } from '../../src/storage';

/** A pretend local storage. "data" shows what was saved. */
export function store(
  start: Record<string, string> = {},
): Store & { data: Record<string, string> } {
  const data = { ...start };
  return {
    data,
    getItem: (name) => data[name] ?? null,
    setItem: (name, value) => {
      data[name] = value;
    },
  };
}

/** A storage that refuses everything, like a browser with storage switched off. */
export const refusingStore: Store = {
  getItem: () => {
    throw new Error('no storage');
  },
  setItem: () => {
    throw new Error('no storage');
  },
};
