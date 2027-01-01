import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end smoke test (`npm run e2e`). Run `npm run build` first.
 *
 * Starts its own mock API with a throwaway database, so it never touches your
 * dev data, and serves the production build on port 3100 so it does not clash
 * with `npm run dev` on 3000.
 *
 * The mock API must be on port 4000: `API_BASE_URL` is read when the frontend
 * is built. Stop any other mock API (`npm run mock`) before running this.
 */
const APP_PORT = 3100;
const APP_URL = `http://localhost:${APP_PORT}`;
const API_URL = 'http://localhost:4000';
const storage = path.join(os.tmpdir(), `ftn-e2e-${Date.now()}`);

/**
 * Forget API responses cached by earlier runs. `next start` keeps fetched data
 * in .next/cache/fetch-cache across restarts and serves it stale while it
 * revalidates, so a catalog cached by the last run (with its test listing)
 * would show before this run's empty mock API. Only the main process does
 * this: workers load this file too, after the servers are already up.
 */
if (!process.env.TEST_WORKER_INDEX) {
  const fetchCache = fileURLToPath(new URL('./.next/cache/fetch-cache', import.meta.url));
  fs.rmSync(fetchCache, { recursive: true, force: true });
}

export default defineConfig({
  testDir: './e2e',
  // One flow, one browser: this is a smoke test, not a full suite.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 5 * 60_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    navigationTimeout: 60_000,
    actionTimeout: 30_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node ../mock-api/src/server.js',
      url: `${API_URL}/v1/products`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: '4000',
        MOCK_STORAGE_DIR: storage,
        ALLOWED_ORIGINS: APP_URL,
        FRONTEND_URL: APP_URL,
      },
    },
    {
      command: `npx next start -p ${APP_PORT}`,
      url: APP_URL,
      reuseExistingServer: false,
      // Generous: `next start` can take minutes on a slow or busy machine.
      timeout: 6 * 60_000,
    },
  ],
});
