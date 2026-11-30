// Shared helpers for the parts of the page shown over the 3D view.

/** Finds an element on the page by its id. Stops with a clear error if it is missing. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The page has no #${id}.`);
  return element as T;
}
