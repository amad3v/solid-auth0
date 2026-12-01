import { defineConfig, devices } from '@playwright/test';

import { E2E_ORIGIN } from './e2e/constants.ts';

/**
 * End-to-end tests against a real Auth0 tenant (`pnpm test:e2e`). Set the
 * tenant up once with `e2e/setup-tenant.ts`, which writes `.env.e2e.local`.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  // One shared test user: run serially so sessions and refresh-token rotation
  // of one test cannot interfere with another.
  workers: 1,
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: E2E_ORIGIN,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'vite --config e2e/vite.config.ts',
    url: E2E_ORIGIN,
    reuseExistingServer: !process.env.CI,
  },
});
