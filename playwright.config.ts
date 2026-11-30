import { defineConfig, devices } from '@playwright/test';

// The browser tests start their own copy of the game on a separate port. They never
// reuse a server that is already running, so they always test this game's current code,
// even if the dev server (port 5180) or another project is running.
const testPort = 5181;
const url = `http://localhost:${testPort}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: url,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${testPort}`,
    url,
    reuseExistingServer: false,
  },
});
