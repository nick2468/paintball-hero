import { defineConfig } from 'vitest/config';
import { offlineCopy } from './src/offline/plugin';

// One config for the dev server, the build and the unit tests.
export default defineConfig({
  // Load the game's files from beside index.html, not from the top of the web site. Then
  // the built game works in a sub-folder, such as GitHub Pages at /paintball-hero/.
  base: './',
  // Builds sw.js, which keeps a copy of the game for playing offline (SPEC 17.4).
  plugins: [offlineCopy()],
  server: {
    // The game has its own port. 5173 is Vite's default, and other projects on the same
    // computer often use it already.
    port: 5180,
    strictPort: true,
  },
  build: {
    // Three.js alone is about 600 kB. That is normal for a 3D game, so warn only above
    // 1000 kB. Splitting Three.js into its own file would not make the download smaller.
    chunkSizeWarningLimit: 1000,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
