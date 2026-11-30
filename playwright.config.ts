import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:5173';

// Browser tests start the dev server, then open the game in Chromium.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: url,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url,
    reuseExistingServer: true,
  },
});
