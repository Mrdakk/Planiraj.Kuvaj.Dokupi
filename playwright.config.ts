import { defineConfig, devices } from '@playwright/test';

/**
 * Own port and no .env files: the journey writes data, so it must never reach a running
 * dev server that talks to the real Supabase.
 */
const PORT = 8095;
const URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  retries: 0,
  reporter: 'line',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: URL,
    viewport: { width: 390, height: 844 },
    locale: 'sr-RS',
    trace: 'off',
    actionTimeout: 15_000,
  },
  webServer: {
    command: `npx expo start --web --port ${PORT} --clear`,
    env: { CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1' },
    url: URL,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
