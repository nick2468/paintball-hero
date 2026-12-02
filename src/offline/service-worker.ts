// The service worker: a small helper the browser keeps beside the game (SPEC 17.4). Once
// the iPad has opened the game online, it keeps a copy of every game file, so the game
// plays with no internet. src/offline/plugin.ts builds it into sw.js, and fills in the
// build details below. It runs only in the built game, never on the dev server.

import { chooseAnswer } from './answers';

/** Filled in by src/offline/plugin.ts when the game is built. */
interface Build {
  /** Changes whenever any game file changes. */
  version: string;
  /** Every game file, as an address beside sw.js. */
  files: string[];
  networkWaitSeconds: number;
}
const build = JSON.parse('__OFFLINE_BUILD__') as Build;
const copyName = `paintball-hero-${build.version}`;

// The parts of a service worker this file uses. TypeScript's own service worker types
// cannot be mixed with the page's types, so these few are written out here.
interface WaitEvent extends Event {
  waitUntil(work: Promise<unknown>): void;
}
interface FetchEvent extends WaitEvent {
  readonly request: Request;
  respondWith(answer: Promise<Response>): void;
}
interface Worker {
  addEventListener(type: 'install' | 'activate', listener: (event: WaitEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
  skipWaiting(): Promise<void>;
  readonly clients: { claim(): Promise<void> };
  readonly location: Location;
}
const worker = self as unknown as Worker;

// Save every game file the first time, so one visit online is enough.
worker.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(copyName)
      .then((copy) => copy.addAll(build.files))
      .then(() => worker.skipWaiting()),
  );
});

// Throw away the copies of older versions, and look after the open game straight away.
worker.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n !== copyName).map((n) => caches.delete(n))),
      )
      .then(() => worker.clients.claim()),
  );
});

worker.addEventListener('fetch', (event) => {
  const { request } = event;
  const origin = worker.location.origin;
  // Only the game's own files. Anything else goes to the network as usual.
  if (request.method !== 'GET' || new URL(request.url).origin !== origin) return;
  event.respondWith(
    chooseAnswer(
      {
        network: () => fetch(request),
        // ?fps and ?touch change nothing in the files, so ignore them when looking. Ignore
        // "Vary" too: a server may say its answer differs by request headers that do not
        // matter here, and then the saved copy would never match.
        saved: () => caches.match(request, { ignoreSearch: true, ignoreVary: true }),
        save: (answer) => {
          void caches.open(copyName).then((copy) => copy.put(request, answer));
        },
        wait: (seconds) => new Promise((done) => setTimeout(done, seconds * 1000)),
      },
      origin,
      build.networkWaitSeconds,
    ).then((answer) => answer ?? Response.error()),
  );
});
