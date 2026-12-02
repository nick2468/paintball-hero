// Starts the offline copy (SPEC 17.4). Only in the built game: the dev server and the
// browser tests never get a service worker, so they always load the newest code.

export function keepOfflineCopy(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    // If it cannot start (for example in a private window), the game still plays online.
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
