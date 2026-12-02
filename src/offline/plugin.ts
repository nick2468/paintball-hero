// A small build step for the offline copy (SPEC 17.4). When the game is built, it builds
// src/offline/service-worker.ts into sw.js, adds the home screen manifest and icon, and
// fills in the list of every game file, a version that changes with them, and the
// network wait time from src/settings.ts.
// It runs on the computer that builds the game, never in the browser.

import type { Plugin } from 'vite';
import { offline } from '../settings';
import { iconFile, iconSvg, manifest, manifestFile, pngFile, pngSizes } from './home-screen';

const workerFile = 'sw.js';
const placeholder = /(["'`])__OFFLINE_BUILD__\1/;
/** The service worker's own file, from the top of the project. */
const workerSource = 'src/offline/service-worker.ts';

/**
 * A short code that changes when the text changes (the FNV-1a hash). The built files'
 * names already change with what is in them, so a hash of the names and index.html is
 * enough to tell versions apart.
 */
function shortCode(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16);
}

export function offlineCopy(): Plugin {
  return {
    name: 'paintball-hero-offline-copy',
    apply: 'build',
    // Run after Vite has made index.html, so it is in the list too.
    enforce: 'post',
    buildStart() {
      this.emitFile({ type: 'chunk', id: workerSource, fileName: workerFile });
      this.emitFile({ type: 'asset', fileName: manifestFile, source: manifest() });
      this.emitFile({ type: 'asset', fileName: iconFile, source: iconSvg() });
    },
    generateBundle(_options, bundle) {
      const worker = bundle[workerFile];
      if (worker?.type !== 'chunk') throw new Error(`The build has no ${workerFile}.`);
      // The PNG icons are in the public folder, which Vite copies as it is.
      const names = [...Object.keys(bundle), ...pngSizes.map(pngFile)]
        .filter((name) => name !== workerFile)
        .sort();
      const page = bundle['index.html'];
      const pageText = page?.type === 'asset' ? String(page.source) : '';
      const build = {
        version: shortCode(names.join('\n') + pageText),
        // './' is the game's own address, which opens index.html.
        files: ['./', ...names.map((name) => `./${name}`)],
        networkWaitSeconds: offline.networkWaitSeconds,
      };
      if (!placeholder.test(worker.code)) throw new Error(`${workerFile} has no build details.`);
      worker.code = worker.code.replace(placeholder, JSON.stringify(JSON.stringify(build)));
    },
  };
}
