import { defineConfig, devices } from '@playwright/test';

/** Against the whole app from docker-compose.staging.yml, with nothing faked. Start it first. */
export default defineConfig({
  testDir: './e2e-app',
  testMatch: '**/*.e2e.ts',
  forbidOnly: !!process.env.CI,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    ...devices['Desktop Firefox'],
    baseURL: 'http://localhost:3000',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
});
