import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  /* Run tests in parallel */
  fullyParallel: false,
  /* Fail the build on CI if any test.only is accidentally left in */
  forbidOnly: !!process.env.CI,
  /* Retry on CI */
  retries: process.env.CI ? 1 : 0,
  /* Single worker to avoid port conflicts */
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    /* Base URL served by vite preview */
    baseURL: 'http://localhost:4173',
    /* Collect traces on failure */
    trace: 'on-first-retry',
    /* Generous default timeout for a WebGL game */
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  /* Start the production preview server automatically; reuse if already running */
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  /* Global test timeout - game-over may take up to 60 s */
  timeout: 90_000,
});
