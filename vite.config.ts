import { defineConfig } from 'vitest/config';

// One config for the dev server, the build and the unit tests.
export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
