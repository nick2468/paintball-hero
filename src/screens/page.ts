// Shared helpers for the parts of the page shown over the 3D view.

/** Finds an element on the page by its id. Stops with a clear error if it is missing. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The page has no #${id}.`);
  return element as T;
}

/** A screen shown over the 3D view, such as the pause screen. */
export interface Overlay {
  show(): void;
  hide(): void;
  shown(): boolean;
}

/** Shows and hides the screen with this id. */
export function overlay(id: string): Overlay {
  const element = byId(id);
  return {
    show: () => {
      element.hidden = false;
    },
    hide: () => {
      element.hidden = true;
    },
    shown: () => !element.hidden,
  };
}

/** Calls a function when the button with this id is clicked. */
export function onClick(id: string, run: () => void): void {
  byId<HTMLButtonElement>(id).addEventListener('click', run);
}

/** Shows lines of text in an element, with a line break between each. */
export function showLines(element: HTMLElement, lines: readonly string[]): void {
  element.replaceChildren(
    ...lines.flatMap((line, i) => (i === 0 ? [line] : [document.createElement('br'), line])),
  );
}
