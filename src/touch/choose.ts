// Chooses between touch controls and the keys and mouse (SPEC 17.2).

/**
 * True for a touch screen with no mouse, such as an iPad. An iPad with a trackpad has a
 * fine pointer too, so it keeps the keys and mouse. Adding ?touch to the address forces
 * touch controls, to try them on a computer and in the browser tests.
 */
export function wantsTouch(matches: (query: string) => boolean, search: string): boolean {
  if (new URLSearchParams(search).has('touch')) return true;
  return matches('(pointer: coarse)') && !matches('(any-pointer: fine)');
}
